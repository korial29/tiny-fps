import { describe, expect, it } from 'vitest';
import { INTERP_DELAY, RUN_SPEED } from '../../shared/constants/core';
import { decodeInput, encodeInput } from '../../shared/protocol/input';
import { EV, KEY } from '../../shared/types';
import type { PlayerState, SnapPlayer } from '../../shared/types';
import { yard } from '../../../test/yard';
import { createPredictor } from './predict';
import { STEP, world, snapPlayer, snapshot, fwd } from '../../../test/predict';

describe('the local visual preview', () => {
  it('draws from the latest tick toward the next without changing prediction, inputs or events', () => {
    const pred = createPredictor(world);
    pred.you(1);
    pred.snapshot(snapshot(1, snapPlayer(1)), 0);
    pred.step(fwd, STEP);
    const current = pred.me(1)!;
    const previous = pred.me(0)!;
    expect(pred.view(0, fwd)!.z).toBe(current.z);
    expect(current.z).toBeLessThan(previous.z);
    const half = pred.view(0.5, fwd)!;
    const end = pred.view(1, fwd)!;
    expect(end.z).toBeLessThan(current.z);
    expect(half.z).toBeCloseTo((current.z + end.z) / 2, 8);
    expect(pred.me(1)).toEqual(current);
    expect(pred.events().ev).toBe(0);
    const input = pred.step(fwd, 2 * STEP);
    expect(input.seq).toBe(1);
    expect(pred.me(1)!.z).toBeCloseTo(end.z, 8);
  });

  it('previews a jump without committing its event or changing the next simulated input', () => {
    const pred = createPredictor(world);
    pred.you(1);
    pred.snapshot(snapshot(1, snapPlayer(1, { vz: 0 })), 0);
    const current = pred.me(1)!;
    const jump = { ...fwd, keys: KEY.JUMP };
    expect(pred.view(1, jump)!.y).toBeGreaterThan(current.y);
    expect(pred.events().ev).toBe(0);
    expect(pred.me(1)).toEqual(current);
    expect(pred.step(jump, STEP).keys).toBe(KEY.JUMP);
    expect(pred.events().ev & EV.JUMP).toBe(EV.JUMP);
  });

  it('does not preview through a wall', () => {
    const pred = createPredictor(yard);
    pred.you(1);
    pred.snapshot(snapshot(1, snapPlayer(1, { x: 99.58, y: 0, z: 10, vx: RUN_SPEED, vz: 0 })), 0);
    const intoWall = { keys: KEY.FORWARD, yaw: -Math.PI / 2, pitch: 0 };
    expect(pred.view(1, intoWall)!.x).toBeLessThanOrEqual(99.6);
    pred.step(intoWall, STEP);
    expect(pred.me(1)!.x).toBeLessThanOrEqual(99.6);
  });
});

describe('own player', () => {
  it('is unknown until a snapshot shows it, but numbers and keeps the inputs meanwhile', () => {
    const pred = createPredictor(world);
    pred.you(3);
    expect(pred.me(0)).toBeUndefined();
    expect(pred.step(fwd)).toEqual({ ...fwd, seq: 0 });
    expect(pred.step(fwd).seq).toBe(1);
    pred.snapshot(snapshot(1, snapPlayer(9)), 0);
    expect(pred.me(0)).toBeUndefined();

    // The first snapshot with the own player replays what it has not acked.
    pred.snapshot(snapshot(2, snapPlayer(3, { ack: 0 })), 10);
    expect(pred.me(1)).toMatchObject({ id: 3, x: 8, z: Math.fround(70 - 0.1) });
  });

  it('reports what happened in its live steps once: the events or-ed, the fastest landing', () => {
    const pred = createPredictor(world);
    pred.you(0);
    pred.snapshot(snapshot(1, snapPlayer(0, { vz: 0 })), 0);
    expect(pred.events()).toEqual({ ev: 0, fall: 0 });
    // A jump, then a fall back to the roof: JUMP, then LAND with the speed it came down at.
    pred.step({ keys: KEY.JUMP, yaw: 0, pitch: 0 });
    expect(pred.events()).toEqual({ ev: EV.JUMP, fall: 0 });
    expect(pred.events()).toEqual({ ev: 0, fall: 0 });
    let all = 0;
    let fall = 0;
    for (let k = 0; k < 60; k++) {
      pred.step({ keys: 0, yaw: 0, pitch: 0 });
      const e = pred.events();
      all |= e.ev;
      fall = Math.max(fall, e.fall);
    }
    expect(all).toBe(EV.LAND);
    expect(fall).toBeGreaterThan(6);
    // A snapshot replays the steps it has not acked: that is not a second jump.
    pred.step({ keys: KEY.JUMP, yaw: 0, pitch: 0 });
    pred.events();
    pred.snapshot(snapshot(2, snapPlayer(0, { vz: 0 })), 100);
    expect(pred.events()).toEqual({ ev: 0, fall: 0 });
    expect(pred.me(1)!.ground).toBe(false);
  });

  it('eases between the state before and after the last step', () => {
    const pred = createPredictor(world);
    pred.you(0);
    pred.snapshot(snapshot(1, snapPlayer(0)), 0);
    expect(pred.me(0)!.z).toBe(70);
    pred.step(fwd);
    expect(pred.me(0)!.z).toBeCloseTo(70);
    expect(pred.me(0.5)!.z).toBeCloseTo(69.95);
    expect(pred.me(1)!.z).toBeCloseTo(69.9);
    // alpha is clamped.
    expect(pred.me(-1)!.z).toBeCloseTo(70);
    expect(pred.me(3)!.z).toBeCloseTo(69.9);
    // Yaw goes the short way round, and stays in [0, 2π).
    pred.snapshot(snapshot(2, snapPlayer(0, { yaw: 6.2, ack: 0 })), 20);
    pred.step({ keys: 0, yaw: 0.1, pitch: 0.2 });
    const yaw = pred.me(0.5)!.yaw;
    expect(yaw).toBeCloseTo(0.0084, 3);
    expect(yaw).toBeGreaterThanOrEqual(0);
    expect(yaw).toBeLessThan(2 * Math.PI);
    expect(pred.me(0.5)!.pitch).toBeCloseTo(0.1);
  });

  it('resets to the host state and replays only what is unacked', () => {
    const pred = createPredictor(world);
    pred.you(0);
    pred.snapshot(snapshot(1, snapPlayer(0)), 0);
    for (let k = 0; k < 10; k++) {
      pred.step(fwd);
    }
    expect(pred.me(1)!.z).toBeCloseTo(69);
    // The host applied seqs 0..5 and is where 6 steps put it: 4 are replayed on top of it.
    pred.snapshot(snapshot(2, snapPlayer(0, { z: 69.4, ack: 5 })), 50);
    expect(pred.me(1)!.z).toBeCloseTo(69);
    // A host that disagrees wins: it is somewhere else and the replay starts from there.
    pred.snapshot(snapshot(3, snapPlayer(0, { z: 64, ack: 5 })), 60);
    expect(pred.me(1)!.z).toBeCloseTo(63.6);
    // Everything acked: nothing left to replay.
    pred.snapshot(snapshot(4, snapPlayer(0, { z: 64, ack: 9 })), 70);
    expect(pred.me(1)!.z).toBeCloseTo(64);
    expect(pred.me(0)!.z).toBeCloseTo(64);
  });

  it('keeps the ack and the tackler out of the states it hands out, own and others', () => {
    const pred = createPredictor(world);
    pred.you(0);
    pred.snapshot(
      snapshot(1, snapPlayer(0, { stun: 30, by: 3, ack: 5 }), snapPlayer(1, { stun: 20, by: 2 })),
      0,
    );
    const [mine] = [pred.me(1)!];
    expect(mine.stun).toBe(30);
    expect(mine).not.toHaveProperty('by');
    expect(mine).not.toHaveProperty('ack');
    const [other] = pred.others(0);
    expect(other.stun).toBe(20);
    expect(other).not.toHaveProperty('by');
  });

  it('counts acks round the u16 wrap', () => {
    const pred = createPredictor(world);
    pred.you(0);
    // Inputs numbered before the own player is known: only the last 120 are kept.
    for (let k = 0; k < 65534; k++) {
      pred.step(fwd);
    }
    pred.snapshot(snapshot(1, snapPlayer(0, { ack: 65530 })), 0);
    // 65531, 65532 and 65533 are unacked.
    expect(pred.me(1)!.z).toBeCloseTo(70 - 0.3);
    const wrap = [pred.step(fwd).seq, pred.step(fwd).seq, pred.step(fwd).seq, pred.step(fwd).seq];
    expect(wrap).toEqual([65534, 65535, 0, 1]);
    // The host is at 65535: 0 and 1 come after it, across the wrap.
    pred.snapshot(snapshot(2, snapPlayer(0, { z: 64, ack: 65535 })), 10);
    expect(pred.me(1)!.z).toBeCloseTo(64 - 0.2);
    pred.snapshot(snapshot(3, snapPlayer(0, { z: 64, ack: 0 })), 20);
    expect(pred.me(1)!.z).toBeCloseTo(64 - 0.1);
    pred.snapshot(snapshot(4, snapPlayer(0, { z: 64, ack: 1 })), 30);
    expect(pred.me(1)!.z).toBeCloseTo(64);
  });

  it('starts from the initial ack: the host has applied nothing, input 0 is still pending', () => {
    const pred = createPredictor(world);
    pred.you(0);
    pred.snapshot(snapshot(1, snapPlayer(0)), 0);
    pred.step(fwd);
    pred.snapshot(snapshot(2, snapPlayer(0, { ack: 0xffff })), 10);
    expect(pred.me(1)!.z).toBeCloseTo(69.9);
  });

  it('keeps the pending list bounded', () => {
    const pred = createPredictor(world);
    pred.you(0);
    pred.snapshot(snapshot(1, snapPlayer(0)), 0);
    for (let k = 0; k < 500; k++) {
      pred.step({ ...fwd, keys: 0 });
    }
    // Nothing acked since: only the newest 120 are replayed (12 m).
    pred.snapshot(snapshot(2, snapPlayer(0, { vz: 0 })), 10);
    expect(pred.me(1)!.z).toBe(70);
    for (let k = 0; k < 500; k++) {
      pred.step(fwd);
    }
    pred.snapshot(snapshot(3, snapPlayer(0, { vz: 0 })), 20);
    expect(pred.me(1)!.z).toBeCloseTo(70 - 12, 0);
  });
});

describe('other players', () => {
  const at = (id: number, x: number, over: Partial<SnapPlayer> = {}) =>
    snapPlayer(id, { x, ...over });

  const fed = () => {
    const pred = createPredictor(world);
    pred.you(0);
    // Snapshots every 3 ticks (50 ms), arriving on time from t = 1000; player 1 runs along x, 2
    // leaves, 3 arrives.
    pred.snapshot(snapshot(3, at(0, 5), at(1, 10), at(2, 20)), 1000);
    pred.snapshot(snapshot(6, at(0, 5), at(1, 11), at(2, 20)), 1050);
    pred.snapshot(snapshot(9, at(0, 5), at(1, 12)), 1100);
    pred.snapshot(snapshot(12, at(0, 5), at(1, 13), at(3, 30)), 1150);
    return pred;
  };
  const x = (list: PlayerState[], id: number) => list.find(p => p.id === id)?.x;

  it('draws them INTERP_DELAY in the past, between the surrounding snapshots', () => {
    const pred = fed();
    // now - 100 = 1075: halfway between the snapshots at 1050 and 1100.
    expect(x(pred.others(1075 + INTERP_DELAY), 1)).toBeCloseTo(11.5);
    expect(x(pred.others(1050 + INTERP_DELAY), 1)).toBeCloseTo(11);
    expect(x(pred.others(1062.5 + INTERP_DELAY), 1)).toBeCloseTo(11.25);
  });

  it('clamps to the first and the newest snapshot', () => {
    const pred = fed();
    expect(x(pred.others(1000), 1)).toBe(10);
    expect(x(pred.others(5000), 1)).toBe(13);
    // Just past the newest: still the newest.
    expect(x(pred.others(1150 + INTERP_DELAY + 1), 1)).toBe(13);
  });

  it('leaves out the own player and the ones missing from the latest snapshot', () => {
    const pred = fed();
    const list = pred.others(1060 + INTERP_DELAY);
    expect(list.map(p => p.id).sort()).toEqual([1, 3]);
    // A newcomer is drawn where it stands, with nothing to interpolate from.
    expect(x(list, 3)).toBe(30);
    expect(pred.others(1000).map(p => p.id)).toEqual([1, 3]);
  });

  it('interpolates yaw along the shortest arc and keeps ground and vy of the newer one', () => {
    const pred = createPredictor(world);
    pred.you(0);
    pred.snapshot(snapshot(6, at(1, 10, { yaw: 6.2, ground: true, vy: 0 })), 1000);
    pred.snapshot(snapshot(12, at(1, 10, { yaw: 0.1, pitch: 0.4, ground: false, vy: 3 })), 1100);
    const [p] = pred.others(1050 + INTERP_DELAY);
    expect(p.yaw).toBeCloseTo(0.0084, 3);
    expect(p.pitch).toBeCloseTo(0.2);
    expect(p).toMatchObject({ ground: false, vy: 3 });
    expect(pred.others(1000 + INTERP_DELAY)[0].yaw).toBeCloseTo(6.2);
    expect(pred.others(1100 + INTERP_DELAY)[0].yaw).toBeCloseTo(0.1);
  });

  it('is empty before any snapshot, and bounds its history', () => {
    const pred = createPredictor(world);
    expect(pred.others(0)).toEqual([]);
    for (let k = 0; k < 200; k++) {
      pred.snapshot(snapshot(2 * k, at(1, k)), k * 2 * STEP);
    }
    expect(x(pred.others(198 * 2 * STEP + INTERP_DELAY), 1)).toBeCloseTo(198);
    // Interpolating inside the kept history still works.
    expect(x(pred.others(198.5 * 2 * STEP + INTERP_DELAY), 1)).toBeCloseTo(198.5);
  });
});

describe('view tick', () => {
  const pred = () => {
    const p = createPredictor(world);
    p.you(0);
    return p;
  };
  const idle = { keys: 0, yaw: 0, pitch: 0 };

  it('is the snapshot tick the others are drawn at, interpolated like their positions', () => {
    const p = pred();
    p.snapshot(snapshot(10, snapPlayer(0)), 1000);
    p.snapshot(snapshot(16, snapPlayer(0)), 1100);
    expect(p.step(idle, 1050 + INTERP_DELAY).view).toBe(13);
    expect(p.step(idle, 1025 + INTERP_DELAY).view).toBe(11.5);
    // Clamped to the first and the newest snapshot, like the others.
    expect(p.step(idle, 0).view).toBe(10);
    expect(p.step(idle, 9000).view).toBe(16);
  });

  it('goes the short way round the u16 tick circle, and stays in [0, 65536)', () => {
    const p = pred();
    p.snapshot(snapshot(65532, snapPlayer(0)), 1000);
    p.snapshot(snapshot(2, snapPlayer(0)), 1100);
    expect(p.step(idle, 1000 + INTERP_DELAY).view).toBe(65532);
    expect(p.step(idle, 1025 + INTERP_DELAY).view).toBe(65533.5);
    expect(p.step(idle, 1050 + INTERP_DELAY).view).toBe(65535);
    expect(p.step(idle, 1075 + INTERP_DELAY).view).toBe(0.5);
    expect(p.step(idle, 1100 + INTERP_DELAY).view).toBe(2);
  });

  it('is rounded to the wire, and absent without a clock or a snapshot', () => {
    const p = pred();
    expect(p.step(idle, 5000).view).toBeUndefined();
    p.snapshot(snapshot(10, snapPlayer(0)), 1000);
    p.snapshot(snapshot(16, snapPlayer(0)), 1100);
    const i = p.step(idle, 1016.5 + INTERP_DELAY);
    expect(i.view).not.toBe(10 + 3 * 0.33);
    expect(i.view).toBe(Math.round(i.view! * 256) / 256);
    expect(i.view).toBeCloseTo(10.99, 1);
    expect(decodeInput(encodeInput(i))!.view).toBe(i.view);
    expect(p.step(idle).view).toBeUndefined();
  });
});
