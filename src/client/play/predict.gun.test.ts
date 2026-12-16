import { describe, expect, it } from 'vitest';
import { AMMO_MAX, CHARGE_MAX, CHARGE_TICKS } from '../../shared/constants/guns';
import { HP_MAX } from '../../shared/constants/health';
import { INTERP_DELAY, TICK_HZ } from '../../shared/constants/core';
import { ROOFTOPS } from '../../shared/map';
import { move, spawn } from '../../shared/physics';
import { decodeInput, encodeInput } from '../../shared/protocol/input';
import { decodeSnapshot } from '../../shared/protocol/decode';
import { Room } from '../../shared/room';
import { EV, KEY } from '../../shared/types';
import type { Conn, Input, PlayerState, SnapPlayer, Snapshot } from '../../shared/types';
import { loaded } from '../../../test/loaded';
import { createPredictor } from './predict';
import { world, snapPlayer, snapshot } from '../../../test/predict';

describe('the gun, predicted', () => {
  const FIRE = { keys: KEY.FIRE, yaw: 0, pitch: 0 };
  const LET_GO = { keys: 0, yaw: 0, pitch: 0 };
  /** FIRE pressed on even steps and let go on odd ones: a tap fires on its release. */
  const tapping = (k: number) => (k % 2 ? LET_GO : FIRE);
  /** A snapshot of the own player (id 0) standing on the start roof, with the gun fields over. */
  const shown = (over: Partial<SnapPlayer>, ack = 0xffff, over2: Partial<Snapshot> = {}) => ({
    ...snapshot(1, snapPlayer(0, loaded({ vz: 0, ack, ...over }))),
    ...over2,
  });

  it('fires a tap on its press, each click a shot, and shows it in the own state', () => {
    const pred = createPredictor(world);
    pred.you(0);
    pred.snapshot(shown({ ammo: 10, shots: 254 }), 0);
    const seen: number[] = [];
    for (let k = 0; k < 6; k++) {
      pred.step(tapping(k));
      seen.push(pred.me(1)!.shots);
    }
    // Shots 254 -> 255 -> 0 -> 1, on every press (the user, 2026-12-12), as the host's strike().
    expect(seen.flatMap((v, k) => (v !== (seen[k - 1] ?? 254) ? [k] : []))).toEqual([0, 2, 4]);
    expect(pred.me(1)).toMatchObject({ ammo: 7, cool: 0, shots: 1 });
  });

  it('charges on a held FIRE, shows the charge in the own state, and fires it whole when let go, after the press’s plain shot', () => {
    const pred = createPredictor(world);
    pred.you(0);
    pred.snapshot(shown({ ammo: 10 }), 0);
    for (let k = 0; k < CHARGE_TICKS; k++) {
      pred.step(FIRE);
    }
    expect(pred.me(1)).toMatchObject({ ammo: 9, shots: 1, charge: CHARGE_TICKS });
    pred.step(LET_GO);
    expect(pred.me(1)).toMatchObject({ ammo: 9 - CHARGE_MAX, shots: 2, charge: 0 });
  });

  it('resets to the host ammo and counters on a snapshot and replays the unacked fire on them', () => {
    const pred = createPredictor(world);
    pred.you(0);
    pred.snapshot(shown({ ammo: 10, shots: 0 }), 0);
    for (let k = 0; k < 6; k++) {
      pred.step(tapping(k));
    }
    expect(pred.me(1)).toMatchObject({ ammo: 7, shots: 3 });
    // The host applied the first 2 inputs (ack 1): one shot, on the press of step 0. 4 are left
    // to replay: shots on steps 2 and 4.
    pred.snapshot(shown({ ammo: 9, shots: 1, cool: 0 }, 1), 50);
    expect(pred.me(1)).toMatchObject({ ammo: 7, shots: 3, cool: 0 });
    // The host and the shots it did not predict: a snapshot with fewer shots wins.
    pred.snapshot(shown({ ammo: 8, shots: 2, cool: 0 }, 5), 100);
    expect(pred.me(1)).toMatchObject({ ammo: 8, shots: 2 });
  });

  it('does not fire without a gun, and keeps its hands off hp, which is the host’s', () => {
    const pred = createPredictor(world);
    pred.you(0);
    pred.snapshot(shown({ ammo: -1, hp: 2 }), 0);
    for (let k = 0; k < 20; k++) {
      pred.step(FIRE);
    }
    expect(pred.me(1)).toMatchObject({ ammo: -1, shots: 0, hp: 2 });
  });

  it('does not fire while the match is over, and takes the gun again when a new one starts', () => {
    const pred = createPredictor(world);
    pred.you(0);
    pred.snapshot(shown({ ammo: 10 }, 0xffff, { over: true }), 0);
    pred.step(FIRE);
    expect(pred.me(1)).toMatchObject({ ammo: 10, shots: 0 });
    pred.snapshot(shown({ ammo: 10 }, 0xffff, { over: false }), 30);
    pred.step(FIRE);
    pred.step(LET_GO);
    expect(pred.me(1)).toMatchObject({ ammo: 9, shots: 1 });
  });

  it('plays a player who is down with no keys, and puts him at his spawn when he gets up', () => {
    const pred = createPredictor(world);
    pred.you(0, 0);
    pred.snapshot(shown({ hp: 0, down: 3, ammo: -1, vz: 0 }), 0);
    const down = { keys: KEY.FORWARD | KEY.FIRE | KEY.JUMP, yaw: 0, pitch: 0 };
    pred.step(down);
    pred.step(down);
    expect(pred.me(1)).toMatchObject({ x: 8, y: 10, z: 70, down: 1, hp: 0, shots: 0 });
    pred.step(down);
    const [sx, sy, sz] = ROOFTOPS.teams[0].spawns[0];
    expect(pred.me(1)).toMatchObject({ x: sx, y: sy, z: sz, down: 0, hp: HP_MAX, ammo: 60 });
    expect(pred.events().ev & EV.RESPAWN).toBe(EV.RESPAWN);
  });

  it('shows a zombie that starts to rise on the body it took, never on the way there', () => {
    const pred = createPredictor(world);
    pred.you(0);
    pred.snapshot(snapshot(1, snapPlayer(0), snapPlayer(1, { x: 60, z: 40 })), 0);
    pred.snapshot(snapshot(3, snapPlayer(0), snapPlayer(1, { x: 16, z: 70, rise: 180 })), 66);
    expect(pred.others(33 + INTERP_DELAY)[0]).toMatchObject({ x: 16, z: 70 });
  });

  it('keeps the ammo of the own state when others fire: the others’ shots are only counters', () => {
    const pred = createPredictor(world);
    pred.you(0);
    pred.snapshot(snapshot(1, snapPlayer(0), snapPlayer(1, { shots: 3, ammo: 20, hp: 4 })), 0);
    pred.snapshot(snapshot(3, snapPlayer(0), snapPlayer(1, { shots: 4, ammo: 19, hp: 3 })), 66);
    expect(pred.others(66 + INTERP_DELAY)[0]).toMatchObject({ id: 1, shots: 4, ammo: 19, hp: 3 });
    // Between two snapshots the gun fields are the newer one's, like the other discrete fields.
    expect(pred.others(33 + INTERP_DELAY)[0]).toMatchObject({ shots: 4, hp: 3 });
    expect(AMMO_MAX).toBe(60);
  });
});

describe('lag compensation through the room', () => {
  const STEP = 1000 / TICK_HZ;
  /** Steps an input takes to reach the host. */
  const LATENCY = 4;
  const PROBE_AT = 60;

  /**
   * B runs sideways at 6 m/s while A's client draws it INTERP_DELAY late. At step `PROBE_AT` A's
   * input (with its view tick) is sent, and when it reaches the host the room rewinds B to it.
   */
  const play = () => {
    const room = new Room({}, ROOFTOPS);
    const peers = ['A', 'B'].map(name => {
      const c: Conn & { bins: ArrayBuffer[] } = {
        bins: [],
        send: d => typeof d !== 'string' && c.bins.push(d),
      };
      room.connect(c);
      room.receive(c, JSON.stringify({ t: 'join', name }));
      return c;
    });
    const [a, b] = peers;
    const pred = createPredictor(world);
    pred.you(0);
    // B at spawn 1 runs sideways, +x, 6 m/s. The reference is what the host holds for it.
    const bHost = spawn(1, world, 0, 1);
    const inFlight: { at: number; data: ArrayBuffer }[] = [];
    let seen = 0;
    let sent: Input | undefined;
    let drawn: PlayerState | undefined;
    let arrival: PlayerState | undefined;
    let rewound: PlayerState | undefined;

    for (let k = 0; k < PROBE_AT + 20; k++) {
      const now = k * STEP;
      const bIn = { seq: k, keys: KEY.RIGHT, yaw: 0, pitch: 0 };
      room.receive(b, encodeInput(bIn));
      move(bHost, bIn, world);
      while (inFlight.length && inFlight[0].at <= k) {
        const { data } = inFlight.shift()!;
        // B as the host holds it, and as it rewinds it, when the probe input arrives.
        if (sent && decodeInput(data)!.seq === sent.seq) {
          arrival = { ...bHost };
          rewound = room.rewind(0, decodeInput(data)!.view).find(p => p.id === 1);
        }
        room.receive(a, data);
      }
      room.tick();
      for (; seen < a.bins.length; seen++) {
        pred.snapshot(decodeSnapshot(a.bins[seen])!, now);
      }
      const input = pred.step({ keys: 0, yaw: 0, pitch: 0 }, now);
      if (k === PROBE_AT) {
        // B as the client draws it at this step.
        [sent, drawn] = [input, pred.others(now).find(p => p.id === 1)];
      }
      inFlight.push({ at: k + LATENCY, data: encodeInput(input) });
    }
    return { sent: sent!, drawn: drawn!, arrival: arrival!, rewound: rewound! };
  };

  it('rewinds B to where the client drew it, which is no longer where B is', () => {
    const r = play();
    // B has run on: at the host it is well clear of where it was drawn (about 100 ms plus the
    // latency back, at 6 m/s).
    expect(r.arrival.x - r.drawn.x).toBeGreaterThan(0.9);
    // The rewind puts it where the client drew it.
    expect(r.rewound.x).toBeCloseTo(r.drawn.x, 2);
    expect(r.rewound.y).toBeCloseTo(r.drawn.y, 2);
    expect(r.rewound.z).toBeCloseTo(r.drawn.z, 2);
  });

  it('carries a view tick on the input that is behind the host tick by the interpolation delay', () => {
    const r = play();
    const ticksBack = PROBE_AT + 1 + LATENCY - r.sent.view!;
    // 100 ms is 6 ticks; the delivery of the snapshots adds up to a snapshot interval.
    expect(ticksBack).toBeGreaterThan((INTERP_DELAY * TICK_HZ) / 1000 + LATENCY - 2);
    expect(ticksBack).toBeLessThan((INTERP_DELAY * TICK_HZ) / 1000 + LATENCY + 4);
  });
});
