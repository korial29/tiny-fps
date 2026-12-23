import { describe, expect, it } from 'vitest';
import { INTERP_DELAY, SNAP_EVERY } from '../../shared/constants/core';
import { ROOFTOPS } from '../../shared/map';
import { decodeSnapshot } from '../../shared/protocol/decode';
import { encodeInput } from '../../shared/protocol/input';
import { Room } from '../../shared/room';
import { KEY } from '../../shared/types';
import type { Conn, PlayerState } from '../../shared/types';
import { createPredictor } from './predict';
import { STEP, snapPlayer, snapshot, world } from '../../../test/predict';

/**
 * The fields a step continues from, as the host and the prediction must agree on them exactly
 * (the yaw is the input's, which me() eases in float64).
 */
const KEPT = ['x', 'y', 'z', 'vx', 'vy', 'vz', 'edge', 'ground', 'mode', 'hp'] as const;
const pick = (p: PlayerState) => KEPT.map(k => p[k]);

/**
 * The own player (red, the hero played by hand) runs and hops on ROOFTOPS, his inputs and the
 * snapshots `LAG` steps late; two blues walk in and out of his team's fog. Each seq's state as the
 * host applied it and as the predictor stepped it; the ids each red snapshot carried.
 */
const LAG = 4;
const N = 240;
const race = (fogged: boolean) => {
  const room = new Room({}, ROOFTOPS);
  // The predictor's world here is a plain one: falls come back at once, as in every mode but capture
  // the flag, whose fall into the void is predict.void.test.ts's.
  room.world.camps = false;
  const peer = (): Conn & { bins: ArrayBuffer[] } => {
    const c: Conn & { bins: ArrayBuffer[] } = {
      bins: [],
      send: d => typeof d !== 'string' && c.bins.push(d),
    };
    return c;
  };
  const [me, blue1, blue2] = [peer(), peer(), peer()];
  for (const [c, name] of [
    [me, 'me'],
    [blue1, 'b1'],
    [blue2, 'b2'],
  ] as const) {
    room.connect(c);
    room.receive(c, JSON.stringify({ t: 'join', name }));
  }
  const of = (c: Conn) => room.players().find(p => p.conn === c)!;
  of(blue1).info = { ...of(blue1).info, team: 1 };
  of(blue2).info = { ...of(blue2).info, team: 1 };
  const [id, b1, b2] = [me, blue1, blue2].map(c => of(c).state.id);
  const team = of(me).info.team;
  expect(team).toBe(0);
  if (fogged) {
    // Blue 1 flickers every other snapshot, blue 2 every third.
    room.view = {
      seen: () =>
        new Set([
          ...(room.ticks % (2 * SNAP_EVERY) ? [] : [b1]),
          ...(room.ticks % (3 * SNAP_EVERY) ? [b2] : []),
        ]),
    };
  }
  const pred = createPredictor(world, { fog: fogged });
  pred.you(id, team, undefined, new Map(room.players().map(p => [p.state.id, p.info.team])));
  const host = new Map<number, unknown[]>();
  const predicted = new Map<number, unknown[]>();
  const carried: number[][] = [];
  const wire: { at: number; data: ArrayBuffer }[] = [];
  const late: { at: number; data: ArrayBuffer }[] = [];
  let read = 0;
  for (let k = 0; k < N + 3 * LAG; k++) {
    if (k < N) {
      const i = pred.step(
        {
          keys: KEY.FORWARD | (k % 37 < 2 ? KEY.JUMP : 0) | (k % 50 > 40 ? KEY.LEFT : 0),
          yaw: Math.sin(k / 30) * 0.6,
          pitch: 0,
        },
        k * STEP,
      );
      // Until a snapshot shows him the predictor only keeps the input: the replay steps it.
      const now = pred.me(1);
      if (now) {
        predicted.set(i.seq, pick(now));
      }
      wire.push({ at: k + LAG, data: encodeInput(i) });
    }
    while (wire.length && wire[0].at <= k) {
      room.receive(me, wire.shift()!.data);
    }
    // The blues walk about on their side, far from the own player.
    for (const [c, n] of [
      [blue1, 1],
      [blue2, 2],
    ] as const) {
      room.receive(c, encodeInput({ seq: k, keys: KEY.FORWARD, yaw: n + k / 40, pitch: 0 }));
    }
    room.tick();
    const p = of(me);
    if (p.ack !== 0xffff) {
      host.set(p.ack, pick(p.state));
    }
    for (; read < me.bins.length; read++) {
      late.push({ at: k + LAG, data: me.bins[read] });
    }
    while (late.length && late[0].at <= k) {
      const s = decodeSnapshot(late.shift()!.data)!;
      carried.push(s.players.map(q => q.id));
      pred.snapshot(s, k * STEP);
    }
  }
  return { host, predicted, carried, ids: { id, b1, b2 } };
};

describe('prediction under the tactics fog', () => {
  it('agrees exactly with the host while enemies flicker in and out of the snapshots', () => {
    const open = race(false);
    const fog = race(true);
    // The fog did hide them: some red snapshots lack a blue, others carry both.
    const { b1, b2 } = fog.ids;
    expect(fog.carried.some(ids => !ids.includes(b1))).toBe(true);
    expect(fog.carried.some(ids => !ids.includes(b2))).toBe(true);
    expect(fog.carried.some(ids => ids.includes(b1) && ids.includes(b2))).toBe(true);
    expect(open.carried.every(ids => ids.includes(b1) && ids.includes(b2))).toBe(true);
    // Every seq the host applied: the prediction stepped it to the very same state, fog or not.
    expect(fog.host.size).toBeGreaterThan(N - 2 * LAG);
    let compared = 0;
    for (const [seq, state] of fog.host) {
      if (fog.predicted.has(seq)) {
        expect(fog.predicted.get(seq), `seq ${seq}`).toEqual(state);
        expect(open.predicted.get(seq), `seq ${seq}`).toEqual(state);
        compared++;
      }
    }
    expect(compared).toBeGreaterThan(N - 4 * LAG);
  });
});

describe('others under the fog', () => {
  /** Snapshots every 50 ms from t = 1000: player 1 runs along x, hidden at 1050 and 1100. */
  const fed = (fog: boolean) => {
    const pred = createPredictor(world, { fog });
    pred.you(0);
    const at = (id: number, x: number) => snapPlayer(id, { x });
    pred.snapshot(snapshot(3, at(0, 5), at(1, 10)), 1000);
    pred.snapshot(snapshot(6, at(0, 5)), 1050);
    pred.snapshot(snapshot(9, at(0, 5)), 1100);
    pred.snapshot(snapshot(12, at(0, 5), at(1, 40)), 1150);
    pred.snapshot(snapshot(15, at(0, 5), at(1, 41)), 1200);
    return pred;
  };
  const x = (list: PlayerState[]) => list.find(p => p.id === 1)?.x;

  it('draws a fogged enemy only once the drawn time reaches his return, from his new spot', () => {
    const pred = fed(true);
    // Drawn between 1050 and 1100: hidden then, though the latest snapshot shows him.
    expect(x(pred.others(1075 + INTERP_DELAY))).toBeUndefined();
    // Between 1100 (hidden) and 1150 (back): at 1150's spot, no slide from 10.
    expect(x(pred.others(1125 + INTERP_DELAY))).toBe(40);
    // Then interpolated as any other.
    expect(x(pred.others(1175 + INTERP_DELAY))).toBeCloseTo(40.5);
  });

  it('keeps the other modes as they were: the latest snapshot says who is there', () => {
    const pred = fed(false);
    // Drawn where the latest snapshot has him, ahead of the drawn time.
    expect(x(pred.others(1075 + INTERP_DELAY))).toBe(41);
  });
});
