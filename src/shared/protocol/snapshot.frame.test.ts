import { describe, expect, it } from 'vitest';
import { MSG_SNAPSHOT, SNAP_BALL, SNAP_HEAD, SNAP_MATCH, SNAP_PLAYER } from './constants';
import { SNAP_ZONE } from './zone';
import { SNAP_BOSS } from './boss';
import { SNAP_ASSAULT } from './assault';
import { decodeSnapshot } from './decode';
import { encodeSnapshot } from './encode';
import { NADE } from '../constants/guns';
import { CUT, FLAG, KEY, LIMB, MODE, SIDE } from '../types';
import type { Ball, FlagState, Snapshot } from '../types';
import { IDLE } from '../../../test/teams';
import { bytes, player } from '../../../test/snapshot';

describe('snapshot frame', () => {
  it('keeps fists selected and carried weapons separate from the reload timer', () => {
    const p = player(1, { fists: true, reload: 96, ammo: 12, blade: true, wield: false });
    const taken = decodeSnapshot(encodeSnapshot({ tick: 1, players: [p], ...IDLE }))!;
    expect(taken.players[0]).toMatchObject({
      fists: true,
      reload: 96,
      ammo: 12,
      blade: true,
      wield: false,
    });
  });

  it('encodes host metadata without copying player states', () => {
    const players = [player(0, { stun: 5, by: 2 }), player(1, { stun: 0, by: 3 })];
    const meta = [
      { ack: 55, by: 9 },
      { ack: 77, by: 8 },
    ];
    const snapshot = { tick: 1, players, ...IDLE };
    const expected = {
      ...snapshot,
      players: players.map((p, i) => ({ ...p, ack: meta[i].ack, by: p.stun ? meta[i].by : 0 })),
    };
    expect(bytes(encodeSnapshot(snapshot, meta))).toEqual(bytes(encodeSnapshot(expected)));
  });

  it('has a 5-byte head, 81 bytes per player, then the match: 10 bytes, a byte per flag at home, the zone’s, the Dictator’s and the landing’s', () => {
    const buf = encodeSnapshot({
      tick: 0x1234,
      players: [
        player(7, {
          x: 1,
          y: 2,
          z: 3,
          vx: -2,
          vy: -1,
          vz: 0.5,
          edge: 12.5,
          yaw: Math.PI,
          pitch: 0.5,
          mode: MODE.WALLRUN,
          wall: SIDE.WEST,
          jumps: 1,
          dashes: 0,
          t: 200,
          dash: 33,
          stun: 40,
          by: 0b1011,
          coyote: 5,
          buffer: 3,
          held: KEY.JUMP,
          hp: 3,
          cool: 6,
          ammo: 44,
          down: 99,
          shots: 250,
          hits: 7,
          blade: true,
          wield: false,
          zap: true,
          swing: 20,
          cut: CUT.RIGHT,
          lost: LIMB.LEG_L,
          // Down: his fall goes in the charge's byte.
          charge: 9,
          fell: 42,
          lock: 300,
          foe: 5,
          pressed: true,
          pushes: 17,
          exec: 2,
          rail: 7,
          railed: true,
          zapping: true,
          fried: true,
          slow: 130,
          mag: 12,
          cap: 70,
          reload: 33,
          rifle: 99,
          clip: 21,
          rifled: true,
          heat: 97,
          hot: true,
          nades: 2,
          lob: 41,
          side: 37,
          sideMag: 9,
          sided: true,
          flak: 17,
          shells: 1,
          flaked: true,
          inFlak: true,
          laden: true,
          tow: 200,
          biteX: 1.5,
          biteY: -2,
          biteZ: 100.03125,
          tuck: 11,
          draw: 23,
          ram: 45,
          bump: true,
          bloom: 13,
          rest: 200,
          // What the animation reads is not sent, nor the last shot's power and stray.
          power: 3,
          stray: 0.02,
          ev: 0xffff,
          fall: 9,
        }),
      ],
      ...IDLE,
      packs: 2 ** 47 + 0x8000_0005,
    });
    expect([SNAP_HEAD, SNAP_PLAYER, SNAP_MATCH]).toEqual([5, 81, 10]);
    expect(buf.byteLength).toBe(
      SNAP_HEAD + SNAP_PLAYER + SNAP_MATCH + 2 + SNAP_ZONE + SNAP_BOSS + SNAP_ASSAULT,
    );
    expect(bytes(buf)).toEqual([
      ...[MSG_SNAPSHOT, 0x12, 0x34, 1, 0],
      7,
      // Big-endian float32: 1, 2, 3, then vx -2, vy -1, vz 0.5 and the edge 12.5.
      ...[0x3f, 0x80, 0, 0],
      ...[0x40, 0, 0, 0],
      ...[0x40, 0x40, 0, 0],
      ...[0xc0, 0, 0, 0],
      ...[0xbf, 0x80, 0, 0],
      ...[0x3f, 0, 0, 0],
      ...[0x41, 0x48, 0, 0],
      0x80,
      0x00, // yaw
      0x13,
      0x88, // pitch 5000
      0x04,
      0xd2, // ack 1234
      0b01010010, // mode 2, wall 2 << 3, jumps 1 << 6, no air dash
      200, // t
      0b10100001, // dash 33, the high bits of the tackler 10 << 6
      0b01011101, // coyote 5, buffer 3 << 3, jump held << 6
      0b11101000, // stun 40, the low bits of the tackler 11 << 6
      // hp 3, cool 6 << 3, ammo 44 << 6, down 99 << 13, blade 1 << 21, zap 1 << 23: 0xac6b33
      ...[0xac, 0x6b, 0x33],
      250, // shots
      7, // hits
      0b10010100, // swing 20, cut RIGHT (2) << 6
      4 | 16, // lost LEG_L, fried << 4
      42, // fell, as he is down (else charge)
      44, // lock 300: 256 + 44, its high bit in exec's byte
      5 | 128, // foe 5, FIRE held at the last step
      17, // pushes
      1 | (2 << 6), // the lock's high bit, exec VICTIM << 6
      8, // rail: 7 ticks plus one
      1 | 4 | 8 | 32, // railed, zapping << 2, rifled << 3, hot << 5
      130, // slow
      12, // mag
      70, // cap
      33, // reload
      100, // rifle: 99 rounds plus one
      21, // clip
      97, // heat
      (2 << 6) | 41, // nade: 2 grenades, 41 ticks before the next
      38 | 128, // side: the Hunter's pistol's 37 shots plus one, in hand << 7
      9, // sideMag
      0, // daze
      18, // flak: 17 shells plus one
      1 | 4 | 8 | 16, // shells 1, flaked << 2, inFlak << 3, laden << 4
      200, // tow
      ...[0, 48, 0xff, 0xc0, 0x0c, 0x81], // the bite, in 1/32 m
      ...[0, 0], // no rocket launcher
      11, // tuck: a big drop's roll ready for 11 more ticks
      23, // draw: a wall jump's push and the weapon's draw, 23 ticks before it fires
      45 | 64, // ram: 45 ticks before he bumps again, bump << 6
      13, // bloom
      200, // rest
      ...[0, 0, 0x01, 0xe0], // red 0, blue 0, clock 480 s, not over
      ...[0x80, 0, 0x80, 0, 0, 5], // packs 0 and 2, 31 and 47
      ...[0, 0], // both flags at home
      0, // no zone (protocol/zone.ts)
      0, // no Dictator (protocol/boss.ts)
      0, // no landing (protocol/assault.ts)
    ]);
  });

  describe('the match and the flags', () => {
    const match = (over: Partial<Snapshot> = {}): Snapshot => ({
      tick: 9,
      players: [],
      ...IDLE,
      ...over,
    });
    const flag = (f: Partial<FlagState>): FlagState => ({ ...IDLE.flags[0], ...f });
    const trip = (m: Snapshot): Snapshot => decodeSnapshot(encodeSnapshot(m))!;

    it('writes the captures, the clock with the over bit, and a flag by its state', () => {
      const buf = encodeSnapshot(
        match({
          score: [2, 3],
          clock: 0x123,
          over: true,
          flags: [
            flag({ state: FLAG.CARRIED, by: 5 }),
            flag({ state: FLAG.DROPPED, x: 1.5, y: -2, z: 100.0625, left: 7 }),
          ],
        }),
      );
      expect(bytes(buf).slice(SNAP_HEAD)).toEqual([
        ...[2, 3, 0x81, 0x23],
        ...[0, 0, 0, 0, 0, 0],
        ...[FLAG.CARRIED, 5],
        ...[FLAG.DROPPED, 0, 24, 0xff, 0xe0, 0x06, 0x41, 7],
        0, // no zone
        0, // no Dictator
        0, // no landing
      ]);
    });

    it('is 15 bytes over the players with both flags home, 29 with both dropped', () => {
      expect(encodeSnapshot(match()).byteLength).toBe(
        SNAP_HEAD + SNAP_MATCH + 2 + SNAP_ZONE + SNAP_BOSS + SNAP_ASSAULT,
      );
      const lying = flag({ state: FLAG.DROPPED, x: 1, y: 2, z: 3, left: 4 });
      expect(encodeSnapshot(match({ flags: [lying, lying] })).byteLength).toBe(
        SNAP_HEAD + SNAP_MATCH + 16 + SNAP_ZONE + SNAP_BOSS + SNAP_ASSAULT,
      );
    });

    it('round-trips every state, the score, the clock and the over bit', () => {
      const states = [
        flag({}),
        flag({ state: FLAG.CARRIED, by: 255 }),
        flag({ state: FLAG.DROPPED, x: -12.3125, y: 14.5, z: 76.0625, left: 10 }),
      ];
      for (const a of states) {
        for (const b of states) {
          for (const over of [false, true]) {
            const m = match({ score: [3, 255], clock: over ? 10 : 32767, over, flags: [a, b] });
            expect(trip(m)).toEqual(m);
          }
        }
      }
    });

    it('rounds a lying flag to 1/16 m and clamps it to the i16 range and its timer to a byte', () => {
      const { flags } = trip(
        match({
          flags: [
            flag({ state: FLAG.DROPPED, x: 1 / 3, y: 5000, z: -5000, left: 300 }),
            flag({ state: FLAG.DROPPED, x: 0.04, left: 3 }),
          ],
        }),
      );
      expect(flags[0].x).toBeCloseTo(1 / 3, 1);
      expect(Math.abs(flags[0].x - 1 / 3)).toBeLessThanOrEqual(1 / 32);
      expect([flags[0].y, flags[0].z, flags[0].left]).toEqual([32767 / 16, -2048, 255]);
      expect(flags[1].x).toBe(0.0625);
    });

    it('rejects a frame cut in a flag, with a flag of no known state, or padded', () => {
      const ok = encodeSnapshot(
        match({ flags: [flag({ state: FLAG.DROPPED, left: 1 }), flag({ state: FLAG.CARRIED })] }),
      );
      expect(decodeSnapshot(ok)).not.toBeNull();
      for (let n = SNAP_HEAD; n < ok.byteLength; n++) {
        expect(decodeSnapshot(ok.slice(0, n)), `cut at ${n}`).toBeNull();
      }
      expect(decodeSnapshot(new Uint8Array([...bytes(ok), 0]).buffer)).toBeNull();
      const bad = new Uint8Array(ok.slice(0));
      bad[SNAP_HEAD + SNAP_MATCH] = 3;
      expect(decodeSnapshot(bad.buffer)).toBeNull();
    });
  });

  describe('the plasma balls', () => {
    const ball = (over: Partial<Ball> = {}): Ball => ({
      id: 200,
      by: 15,
      x: 12.5,
      y: -80.25,
      z: 231.96875,
      dx: 0,
      dy: 0,
      dz: -1,
      burst: false,
      ...over,
    });
    const snap = (balls: Ball[], players = 0): Snapshot => ({
      tick: 3,
      players: Array.from({ length: players }, (_, k) => player(k)),
      ...IDLE,
      balls,
    });

    it('come after the flags, a count and 11 bytes each, and only when there are any', () => {
      expect(SNAP_BALL).toBe(11);
      const none = SNAP_HEAD + SNAP_MATCH + 2 + SNAP_ZONE + SNAP_BOSS + SNAP_ASSAULT;
      expect(encodeSnapshot(snap([])).byteLength).toBe(none);
      expect(encodeSnapshot(snap([ball()])).byteLength).toBe(none + 1 + SNAP_BALL);
      expect(encodeSnapshot(snap([ball(), ball(), ball()])).byteLength).toBe(none + 1 + 33);
      expect(
        bytes(encodeSnapshot(snap([ball({ burst: true, dz: 1, power: 4 })]))).slice(none),
      ).toEqual([...[1, 200, 15 | 128], ...[0x01, 0x90, 0xf5, 0xf8, 0x1c, 0xff], ...[128, 0], 4]);
      // No ball, no key in the snapshot read back.
      expect(decodeSnapshot(encodeSnapshot(snap([])))).not.toHaveProperty('balls');
    });

    it('round-trip the id, the shooter, the burst bit, the place to 1/32 m and the way to about a degree', () => {
      const ways: [number, number][] = [
        [0, 0],
        [1, 0.3],
        [3, -1.2],
        [5.9, 1.5],
        [Math.PI, -0.01],
      ];
      const sent = ways.map(([yaw, pitch], k) =>
        ball({
          id: k * 60,
          by: k * 3,
          burst: k % 2 === 1,
          x: -500 + k * 77.77,
          y: k * 3.3,
          z: 900 - k * 123.4,
          dx: -Math.sin(yaw) * Math.cos(pitch),
          dy: Math.sin(pitch),
          dz: -Math.cos(yaw) * Math.cos(pitch),
        }),
      );
      const got = decodeSnapshot(encodeSnapshot(snap(sent, 8)))!;
      expect(got.players).toHaveLength(8);
      expect(got.balls).toHaveLength(sent.length);
      got.balls!.forEach((b, k) => {
        const s = sent[k];
        expect([b.id, b.by, b.burst]).toEqual([s.id, s.by, s.burst]);
        for (const c of ['x', 'y', 'z'] as const) {
          expect(Math.abs(b[c] - s[c])).toBeLessThanOrEqual(1 / 64);
        }
        expect(Math.hypot(b.dx, b.dy, b.dz)).toBeCloseTo(1, 9);
        const cos = b.dx * s.dx + b.dy * s.dy + b.dz * s.dz;
        expect(Math.acos(Math.min(1, cos))).toBeLessThan(0.02);
      });
    });

    it('carry a grenade in the power byte: bit 6 and its speed in whole m/s, 63 at most', () => {
      const sent = [
        ball({ power: NADE, v: 36 }),
        ball({ id: 7, power: NADE, v: 80.4, burst: true }),
      ];
      const buf = encodeSnapshot(snap(sent));
      expect(bytes(buf).slice(-SNAP_BALL - 1)[0]).toBe(64 | 36);
      expect(bytes(buf).at(-1)).toBe(64 | 63);
      const got = decodeSnapshot(buf)!.balls!;
      expect(got.map(b => [b.power, b.v, b.arc, b.burst])).toEqual([
        [NADE, 36, undefined, false],
        [NADE, 63, undefined, true],
      ]);
    });

    it("carry a ship's missile as a grenade with bit 7 set too", () => {
      const buf = encodeSnapshot(snap([ball({ power: NADE, v: 61, missile: true })]));
      expect(bytes(buf).at(-1)).toBe(192 | 61);
      expect(decodeSnapshot(buf)!.balls![0]).toMatchObject({ power: NADE, v: 61, missile: true });
      expect(decodeSnapshot(buf)!.balls![0].arc).toBeUndefined();
    });

    it('tell a ninja’s smoke bomb from his explosive one: bit 6 of the shooter’s byte, the speed kept', () => {
      const sent = [true, undefined].flatMap(smoke =>
        [false, true].map(burst => ball({ by: 15, power: NADE, v: 36, smoke, burst })),
      );
      const got = decodeSnapshot(encodeSnapshot(snap(sent)))!.balls!;
      expect(got.map(b => [b.by, b.power, b.v, b.smoke, b.burst])).toEqual(
        sent.map(b => [15, NADE, 36, b.smoke, b.burst]),
      );
    });

    it('carry the katana’s arcs of energy in the power byte: bit 7 and the cut that threw it', () => {
      const none = SNAP_HEAD + SNAP_MATCH + 2 + SNAP_ZONE + SNAP_BOSS + SNAP_ASSAULT;
      const sent = [ball({ arc: CUT.ARC_L }), ball({ id: 7, arc: CUT.ARC_R }), ball({ power: 5 })];
      expect(bytes(encodeSnapshot(snap(sent))).at(none + SNAP_BALL)).toBe(128 | CUT.ARC_L);
      const got = decodeSnapshot(encodeSnapshot(snap(sent)))!.balls!;
      expect(got.map(b => [b.arc, b.power])).toEqual([
        [CUT.ARC_L, 1],
        [CUT.ARC_R, 1],
        [undefined, 5],
      ]);
    });

    it('clamps a place out of the i16 range, and rejects a cut, padded or zero-counted tail', () => {
      const [b] = decodeSnapshot(encodeSnapshot(snap([ball({ x: 5000, z: -5000 })])))!.balls!;
      expect([b.x, b.z]).toEqual([32767 / 32, -1024]);
      const ok = encodeSnapshot(snap([ball(), ball({ id: 1 })], 2));
      expect(decodeSnapshot(ok)!.balls).toHaveLength(2);
      // Cut before the count, it is a snapshot without balls; anywhere after it, nothing.
      for (let n = ok.byteLength - 2 * SNAP_BALL; n < ok.byteLength; n++) {
        expect(decodeSnapshot(ok.slice(0, n)), `cut at ${n}`).toBeNull();
      }
      expect(decodeSnapshot(new Uint8Array([...bytes(ok), 0]).buffer)).toBeNull();
      const zero = new Uint8Array([...bytes(encodeSnapshot(snap([]))), 0]);
      expect(decodeSnapshot(zero.buffer)).toBeNull();
    });
  });
});
