// The conquest's region bonuses (shared/perks/; the user, 2026-12-18) predicted as the host plays
// them: landfall's health, highline's armour and seraphfall's sooner respawn come from the kit the
// predictor builds from the roster, and must agree with the host's exactly.
import { describe, expect, it } from 'vitest';
import { DOWN_TICKS } from '../../shared/constants/guns';
import { HP_MAX } from '../../shared/constants/health';
import { ROOFTOPS } from '../../shared/map';
import { PERK_ARMOR, PERK_EARLY, PERK_HP } from '../../shared/perks/data';
import type { Perk } from '../../shared/perks/data';
import { decodeSnapshot } from '../../shared/protocol/decode';
import { encodeInput } from '../../shared/protocol/input';
import { Room } from '../../shared/room';
import { EV, KEY } from '../../shared/types';
import type { PlayerState } from '../../shared/types';
import { peer } from '../../../test/room';
import { STEP } from '../../../test/predict';
import { createPredictor } from './predict';

/** The fields a respawn sets and the bonuses change, with the place. */
const FIELDS = ['hp', 'armor', 'down', 'x', 'y', 'z', 'vx', 'vy', 'vz'] as const;
const pick = (p: PlayerState) => Object.fromEntries(FIELDS.map(f => [f, p[f]]));

/**
 * A ranked room on ROOFTOPS, king of the hill (capture the flag's returns are the host's alone,
 * respawn/): a rank-2 player with `perks` walks, is put down by the host after his
 * input `downAt` and comes back, his inputs `lag` ticks late. Each prediction made once the host's
 * snapshots told of the fall, against the host's state after the same input.
 */
const run = (perks: Perk[], lag = 4, n = 240, downAt = 30) => {
  const room = new Room({ ranked: true, bots: 0, mode: 'zone' }, ROOFTOPS);
  const conn = peer();
  room.connect(conn);
  room.receive(conn, JSON.stringify({ t: 'join', name: 'me', rank: 2, perks }));
  const me = room['peers'].get(conn)!;
  const pred = createPredictor(room.world);
  pred.you(0, 0, undefined, new Map([[0, 0]]), 2, perks);
  const sent: ArrayBuffer[] = [];
  const predicted: (Record<string, unknown> | undefined)[] = [];
  const host: Record<string, unknown>[] = [];
  let up = -1;
  let seen = 0;
  for (let k = 0; k < n + lag; k++) {
    if (k < n) {
      const keys = k % 40 < 20 ? KEY.FORWARD : KEY.LEFT;
      sent.push(encodeInput(pred.step({ keys, yaw: 0, pitch: 0 }, k * STEP)));
      // Nothing to predict from before the first snapshot.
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
  // The fall is the host's alone: unknown to the predictions made before a snapshot carried it.
  const unknown = (j: number) => !predicted[j] || (j > downAt && j <= downAt + lag + 2);
  const differ = host.flatMap((h, j) =>
    unknown(j) || JSON.stringify(h) === JSON.stringify(predicted[j]) ? [] : [j],
  );
  const checked = host.filter((_, j) => !unknown(j)).length;
  return { differ, checked, up: up - downAt, back: host[up] };
};

describe('region bonuses predicted (the user, 2026-12-18)', () => {
  it('agrees with the host exactly on landfall’s health, highline’s armour and seraphfall’s respawn', () => {
    const { differ, checked, up, back } = run(['highline', 'landfall', 'seraphfall']);
    expect(differ).toEqual([]);
    expect(checked).toBeGreaterThan(200);
    expect(up).toBe(DOWN_TICKS - PERK_EARLY);
    // Rank 2 wears one piece of armour.
    expect(back).toMatchObject({ hp: HP_MAX + PERK_HP, armor: 1 + PERK_ARMOR, down: 0 });
  });

  it('agrees with the host exactly without a bonus, the full count down', () => {
    const { differ, up, back } = run([]);
    expect(differ).toEqual([]);
    expect(up).toBe(DOWN_TICKS);
    expect(back).toMatchObject({ hp: HP_MAX, armor: 1, down: 0 });
  });
});
