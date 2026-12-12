import { describe, expect, it } from 'vitest';
import { MSG_INPUT, MSG_SNAPSHOT, RISE_STEP, SNAP_HEAD, SNAP_PLAYER } from './constants';
import { decodeInput, encodeInput } from './input';
import { decodeSnapshot } from './decode';
import { encodeSnapshot } from './encode';
import {
  AMMO_MAX,
  DOWN_TICKS,
  GUN_COOLDOWN,
  PACK_BITS,
  RAIL_MAX,
  RAIL_TICKS,
} from '../constants/guns';
import { ARMOR_MAX, HP_MAX } from '../constants/health';
import { STUMBLE_TICKS } from '../constants/movement';
import { CUT, KEY, LIMB, MODE } from '../types';
import type { SnapPlayer } from '../types';
import { IDLE } from '../../../test/teams';
import { bytes, player } from '../../../test/snapshot';

describe('snapshot frame', () => {
  // Survival's zombie rising from the body (the user, 2026-12-12): five bits of RISE_STEP ticks
  // beside the lock's high bit and the execution.
  it("round-trips a zombie's rise, rounded up to RISE_STEP ticks, beside the lock and exec", () => {
    for (const [rise, sent] of [
      [0, 0],
      [1, RISE_STEP],
      [RISE_STEP, RISE_STEP],
      [RISE_STEP + 1, 2 * RISE_STEP],
      [180, 180],
    ]) {
      const p = player(3, { rise, lock: 300, exec: 2 });
      const back = decodeSnapshot(encodeSnapshot({ tick: 1, players: [p], ...IDLE, packs: 0 }))!;
      expect(back.players[0]).toMatchObject({ rise: sent, lock: 300, exec: 2 });
    }
  });

  it('round-trips the gun fields: health, armour, ammo or no gun, cool, down, the counters, the packs', () => {
    let s = 99;
    const rnd = (n: number) =>
      Math.floor(((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648) * n);
    for (let k = 0; k < 500; k++) {
      const p = player(k % 16, {
        hp: k < 2 ? HP_MAX : rnd(HP_MAX + 1),
        armor: k < 2 ? ARMOR_MAX : rnd(ARMOR_MAX + 1),
        ammo: rnd(AMMO_MAX + 2) - 1,
        cool: rnd(GUN_COOLDOWN + 1),
        down: rnd(DOWN_TICKS + 1),
        rack: rnd(2) === 1,
        shots: rnd(256),
        hits: rnd(256),
        blade: rnd(2) === 1,
        wield: rnd(2) === 1,
        zap: rnd(2) === 1,
        swing: rnd(64),
        cut: rnd(8),
        lost: rnd(6),
        rail: rnd(RAIL_MAX + 2) - 1,
        railed: rnd(2) === 1,
        inRail: rnd(2) === 1,
        zapping: rnd(2) === 1,
        fried: rnd(2) === 1,
        slow: rnd(RAIL_TICKS + 1),
        // The gun bits sit among the movement ones: those must not move.
        mode: rnd(7),
        stun: rnd(STUMBLE_TICKS + 1),
        by: rnd(16),
        held: KEY.JUMP,
      });
      const packs =
        k < 5 ? [0, 1, 0x8000_0000, 0xffff_ffff, 2 ** PACK_BITS - 1][k] : rnd(2 ** PACK_BITS);
      const back = decodeSnapshot(
        encodeSnapshot({ tick: k, players: [p, player(15, { hp: 1, ammo: -1 })], ...IDLE, packs }),
      )!;
      const keys = [
        'hp',
        'armor',
        'ammo',
        'cool',
        'down',
        'rack',
        'shots',
        'hits',
        'blade',
        'wield',
        'zap',
        'swing',
        'cut',
        'lost',
        'rail',
        'railed',
        'inRail',
        'zapping',
        'fried',
        'slow',
        'mode',
        'stun',
        'by',
        'held',
      ] as const;
      expect(keys.map(f => back.players[0][f])).toEqual(keys.map(f => p[f]));
      expect([back.players[1].hp, back.players[1].ammo]).toEqual([1, -1]);
      expect(back.packs).toBe(packs);
    }
  });

  it('puts every extreme of the gun on the wire: no gun, a full gun, down, the highest counters', () => {
    for (const over of [
      { hp: 0, ammo: -1, cool: 0, down: DOWN_TICKS, rack: true, shots: 255, hits: 255 },
      { hp: HP_MAX, ammo: AMMO_MAX, cool: GUN_COOLDOWN, down: 0, rack: false, shots: 0, hits: 0 },
      { hp: 7, ammo: 126, cool: 7, down: 127, shots: 1, hits: 254 },
      // The katana's bits on their own, then all at their highest: none spills into its neighbour.
      { hp: 0, ammo: -1, cool: 0, down: 0, rack: false, blade: true, wield: false, zap: false },
      { hp: 0, ammo: -1, cool: 0, down: 0, rack: false, blade: false, wield: true, zap: false },
      { hp: 0, ammo: -1, cool: 0, down: 0, rack: false, blade: false, wield: false, zap: true },
      { hp: 7, ammo: 126, cool: 7, down: 127, rack: true, blade: true, wield: true, zap: true },
      { blade: true, wield: true, swing: 36, cut: CUT.SLASH },
      { blade: false, wield: false, zap: false, swing: 63, cut: CUT.THRUST },
      { swing: 63, cut: CUT.SLASH, lost: LIMB.LEG_R },
    ]) {
      const [b] = decodeSnapshot(
        encodeSnapshot({ tick: 0, players: [player(2, over)], ...IDLE }),
      )!.players;
      expect(b).toMatchObject(over);
    }
  });

  it('writes a state with no katana fields as no katana: not wielded, no swing, no shock, no limb lost', () => {
    const bare: SnapPlayer = player(1);
    for (const k of ['blade', 'wield', 'swing', 'cut', 'zap', 'lost'] as const) {
      delete bare[k];
    }
    const buf = encodeSnapshot({ tick: 0, players: [bare], ...IDLE });
    const [b] = decodeSnapshot(buf)!.players;
    expect(b).toMatchObject({ blade: false, wield: false, zap: false, swing: 0, cut: 0 });
    expect(b.lost).toBe(LIMB.NONE);
    expect(bytes(buf)[SNAP_HEAD + 46]).toBe(0);
  });

  it('round-trips every limb in byte 46 of the player, bits 0-2, the rest 0', () => {
    for (const lost of Object.values(LIMB)) {
      const buf = encodeSnapshot({
        tick: 0,
        players: [player(3, { lost, swing: 63, cut: CUT.SLASH }), player(4)],
        ...IDLE,
      });
      expect(bytes(buf)[SNAP_HEAD + 46], `limb ${lost}`).toBe(lost);
      const [a, b] = decodeSnapshot(buf)!.players;
      expect([a.lost, a.swing, a.cut, b.id, b.lost]).toEqual([lost, 63, CUT.SLASH, 4, LIMB.NONE]);
    }
  });

  it('reads the packs as 0 when the snapshot has none', () => {
    const { packs, ...bare } = IDLE;
    expect(packs).toBe(0);
    expect(decodeSnapshot(encodeSnapshot({ tick: 0, players: [], ...bare }))!.packs).toBe(0);
  });

  it('round-trips the float32 state exactly, and yaw, pitch within the wire', () => {
    const f = Math.fround;
    const players = [
      player(0, { x: f(12.3), y: f(0.8), z: f(31.7), vy: f(-3.21) }),
      player(3, {
        x: f(12.3),
        y: f(0.8),
        z: f(31.7),
        mode: MODE.GROUND,
        ground: true,
        vy: 0,
        ack: 65535,
        yaw: 0,
        pitch: 1.55,
      }),
      player(255, { x: 0, y: -2.5, z: 300.125, vy: f(9.99) }),
    ];
    const back = decodeSnapshot(encodeSnapshot({ tick: 70000, players, ...IDLE }))!;
    expect(back.tick).toBe(70000 & 0xffff);
    expect(back.players).toHaveLength(3);
    back.players.forEach((b, i) => {
      const p = players[i];
      expect([b.id, b.ground, b.ack]).toEqual([p.id, p.ground, p.ack]);
      // Exact, not close: the predictor resets to these values.
      expect([b.x, b.y, b.z, b.vy]).toEqual([p.x, p.y, p.z, p.vy]);
      expect(Math.abs(b.yaw - p.yaw)).toBeLessThanOrEqual(Math.PI / 65536 + 1e-12);
      expect(Math.abs(b.pitch - p.pitch)).toBeLessThanOrEqual(0.00005 + 1e-12);
    });
  });

  it('rounds a float64 value to the nearest float32, not further', () => {
    const [p] = decodeSnapshot(
      encodeSnapshot({ tick: 0, players: [player(1, { x: 1 / 3, z: -1e-3, vy: 1e9 })], ...IDLE }),
    )!.players;
    expect(p.x).toBe(Math.fround(1 / 3));
    expect(p.z).toBe(Math.fround(-1e-3));
    expect(p.vy).toBe(Math.fround(1e9));
  });

  it('takes an empty snapshot', () => {
    expect(decodeSnapshot(encodeSnapshot({ tick: 5, players: [], ...IDLE }))).toEqual({
      tick: 5,
      players: [],
      ...IDLE,
    });
  });

  it('rejects a wrong type, a truncated or a padded frame, and a wrong count', () => {
    const ok = encodeSnapshot({ tick: 1, players: [player(1), player(2)], ...IDLE });
    expect(decodeSnapshot(ok)).not.toBeNull();
    expect(decodeSnapshot(new ArrayBuffer(0))).toBeNull();
    expect(decodeSnapshot(new ArrayBuffer(SNAP_HEAD - 1))).toBeNull();
    expect(decodeSnapshot(ok.slice(0, ok.byteLength - 1))).toBeNull();
    expect(decodeSnapshot(ok.slice(0, SNAP_HEAD + SNAP_PLAYER))).toBeNull();
    expect(decodeSnapshot(new Uint8Array([...bytes(ok), 0]).buffer)).toBeNull();
    const bad = new Uint8Array(ok.slice(0));
    bad[0] = MSG_INPUT;
    expect(decodeSnapshot(bad.buffer)).toBeNull();
    bad[0] = MSG_SNAPSHOT;
    bad[3] = 3;
    expect(decodeSnapshot(bad.buffer)).toBeNull();
  });

  it('does not take an input frame for a snapshot, nor the reverse', () => {
    expect(decodeSnapshot(encodeInput({ seq: 0, keys: 0, yaw: 0, pitch: 0 }))).toBeNull();
    expect(decodeInput(encodeSnapshot({ tick: 0, players: [], ...IDLE }))).toBeNull();
  });
});
