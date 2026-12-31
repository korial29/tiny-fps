// The ninja's crossbow (the user, 2026-12-31), rank 7 in a ranked room, predicted as the host plays it:
// its bolts, its magazine swapped at the last one and on KEY.RELOAD, through a death.
import { describe, expect, it } from 'vitest';
import { CROSSBOW_MAG, CROSSBOW_MAX } from '../../shared/crossbow/constants';
import { ROLE } from '../../shared/kit';
import { ROOFTOPS } from '../../shared/map';
import { UNLOCKS } from '../../shared/rank/data';
import { decodeSnapshot } from '../../shared/protocol/decode';
import { encodeInput } from '../../shared/protocol/input';
import { Room } from '../../shared/room';
import { KEY } from '../../shared/types';
import type { PlayerState } from '../../shared/types';
import { join, peer, roster } from '../../../test/room';
import { STEP } from '../../../test/predict';
import { createPredictor } from './predict';

const FIELDS = ['rockets', 'tubes', 'rocketed', 'shots', 'cool', 'reload', 'x', 'y', 'z'];
const pick = (p: PlayerState) => JSON.stringify(FIELDS.map(f => +(p[f as keyof PlayerState] ?? 0)));

const LAG = 4;
const CROSSBOW = KEY.BLADE | KEY.RAIL;
/** He fires by bursts, reloads by hand now and then, takes his katana a moment, and is put down after his input DOWN. */
const [N, DOWN] = [520, 260];

const run = (rank: number) => {
  const room = new Room({ ranked: true, bots: 0, mode: 'zone' }, ROOFTOPS);
  join(room, 'first');
  for (let k = 0; k < 90; k++) {
    room.tick();
  }
  const conn = peer();
  room.connect(conn);
  room.receive(conn, JSON.stringify({ t: 'join', name: 'me', rank, role: ROLE.NINJA }));
  const me = room['peers'].get(conn)!;
  const pred = createPredictor(room.world);
  const { players } = roster(conn);
  const own = players.find(p => p.id === me.info.id)!;
  pred.you(own.id, own.team, own.role, new Map(players.map(p => [p.id, p.team])), own.rank);
  const spawned = { ...me.state };
  const sent: ArrayBuffer[] = [];
  const mine: (string | undefined)[] = [];
  const differ: number[] = [];
  const seen = { rocketed: false, reload: false, tubes: new Set<number>(), shots: 0 };
  let [read, checked] = [0, 0];
  for (let k = 0; k < N + LAG; k++) {
    if (k < N) {
      const keys =
        (k % 200 > 180 ? KEY.BLADE : CROSSBOW) |
        (k % 130 < 100 ? KEY.FIRE : 0) |
        (k % 130 === 120 ? KEY.RELOAD : 0) |
        (k % 90 < 45 ? KEY.FORWARD : KEY.LEFT);
      sent.push(encodeInput(pred.step({ keys, yaw: 0, pitch: 0 }, k * STEP)));
      const p = pred.me(1);
      mine.push(p && pick(p));
    }
    const j = k - LAG;
    if (j >= 0) {
      room.receive(conn, sent[j]);
    }
    room.tick();
    if (j >= 0) {
      const p = me.state;
      seen.rocketed ||= !!p.rocketed;
      seen.reload ||= !!p.rocketed && (p.reload ?? 0) > 0;
      seen.tubes.add(p.tubes ?? -1);
      seen.shots = Math.max(seen.shots, p.shots);
      // The news of his fall takes its way to him.
      if (mine[j] && !(j > DOWN && j <= DOWN + LAG + 2)) {
        checked++;
        if (mine[j] !== pick(p)) {
          differ.push(j);
        }
      }
      if (j === DOWN) {
        room['harm'](me, Infinity);
      }
    }
    for (; read < conn.bins.length; read++) {
      pred.snapshot(decodeSnapshot(conn.bins[read])!, k * STEP);
    }
  }
  return { differ, checked, spawned, seen };
};

describe('the ninja’s crossbow predicted', () => {
  it('agrees with the host through bursts, reloads, a change of weapon and a death', () => {
    const { differ, checked, spawned, seen } = run(UNLOCKS.ninja.crossbow);
    expect(differ).toEqual([]);
    expect(checked).toBeGreaterThan(400);
    expect(spawned).toMatchObject({ rockets: CROSSBOW_MAX, tubes: CROSSBOW_MAG });
    // The run did what it says: every count of the magazine seen, and a swap.
    expect(seen).toMatchObject({ rocketed: true, reload: true });
    expect(seen.shots).toBeGreaterThan(CROSSBOW_MAG);
    expect([...seen.tubes].filter(t => t >= 0)).toHaveLength(CROSSBOW_MAG + 1);
  });

  it('never has it in hand under its rank', () => {
    const { differ, seen } = run(UNLOCKS.ninja.crossbow - 1);
    expect(differ).toEqual([]);
    expect(seen.rocketed).toBe(false);
  });
});
