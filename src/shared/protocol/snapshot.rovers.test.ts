import { describe, expect, it } from 'vitest';
import { MAX_ROVERS, SNAP_BALL, SNAP_HEAD, SNAP_MATCH, SNAP_PLAYER, SNAP_ROVER } from './constants';
import { SNAP_ZONE } from './zone';
import { SNAP_BOSS } from './boss';
import { SNAP_ASSAULT } from './assault';
import { decodeSnapshot } from './decode';
import { encodeSnapshot } from './encode';
import { MAX_PLAYERS, VEHICLE } from '../constants/core';
import { FLAG, NOBODY } from '../types';
import type { Ball, FlagState, Rover, Snapshot } from '../types';
import { IDLE } from '../../../test/teams';
import { bytes, player, rover, ROVER_F } from '../../../test/snapshot';

describe('snapshot frame', () => {
  describe('the rovers', () => {
    const snap = (rovers: Rover[] | undefined, players = 0, over: Partial<Snapshot> = {}) => ({
      tick: 3,
      players: Array.from({ length: players }, (_, k) => player(k)),
      ...IDLE,
      ...(rovers && { rovers }),
      ...over,
    });
    const ball: Ball = { id: 9, by: 2, x: 1, y: 2, z: 3, dx: 0, dy: 0, dz: -1, burst: false };
    const lying: FlagState = { state: FLAG.DROPPED, by: 0, x: 4, y: 5, z: 6, left: 7 };

    it('keeps a map without rovers byte for byte', () => {
      const rest = { balls: [ball], flags: [lying, IDLE.flags[1]] as Snapshot['flags'] };
      const none = encodeSnapshot(snap(undefined, 3, rest));
      // The frame of before the rovers: the bare player count, then the match right after the players.
      expect(none.byteLength).toBe(
        SNAP_HEAD +
          3 * SNAP_PLAYER +
          SNAP_MATCH +
          9 +
          SNAP_ZONE +
          SNAP_BOSS +
          SNAP_ASSAULT +
          1 +
          SNAP_BALL,
      );
      expect(bytes(none)[3]).toBe(3);
      expect(bytes(none)[SNAP_HEAD + 3 * SNAP_PLAYER + SNAP_MATCH]).toBe(FLAG.DROPPED);
      expect(bytes(encodeSnapshot(snap([], 3, rest)))).toEqual(bytes(none));
      expect(decodeSnapshot(none)).not.toHaveProperty('rovers');
      // A rover adds its count and its block after the players, and moves nothing else.
      const one = bytes(encodeSnapshot(snap([rover()], 3, rest)));
      expect(one.splice(SNAP_HEAD + 3 * SNAP_PLAYER, SNAP_ROVER)).toHaveLength(SNAP_ROVER);
      expect(one[4]).toBe(1);
      one[4] = 0;
      expect(one).toEqual(bytes(none));
    });

    it("puts the player count in the head's fourth byte and the rover count in its fifth", () => {
      expect([SNAP_ROVER, MAX_ROVERS]).toEqual([57, 15]);
      for (const players of [0, 1, 5, MAX_PLAYERS]) {
        for (let n = 0; n <= MAX_ROVERS; n++) {
          const sent = Array.from({ length: n }, (_, k) => rover(k));
          const buf = encodeSnapshot(snap(sent, players));
          expect(bytes(buf).slice(3, 5)).toEqual([players, n]);
          expect(buf.byteLength).toBe(
            SNAP_HEAD +
              players * SNAP_PLAYER +
              n * SNAP_ROVER +
              SNAP_MATCH +
              2 +
              SNAP_ZONE +
              SNAP_BOSS +
              SNAP_ASSAULT,
          );
          const back = decodeSnapshot(buf)!;
          expect(back.players.map(p => p.id)).toEqual(Array.from({ length: players }, (_, k) => k));
          expect(back.rovers ?? []).toEqual(sent);
          expect('rovers' in back).toBe(n > 0);
        }
      }
      // A rover past MAX_ROVERS is not sent, and the frame stays whole.
      const more = Array.from({ length: MAX_ROVERS + 1 }, (_, k) => rover(k));
      const buf = encodeSnapshot(snap(more, 2));
      expect(bytes(buf)[4]).toBe(MAX_ROVERS);
      expect(decodeSnapshot(buf)!.rovers).toEqual(more.slice(0, MAX_ROVERS));
    });

    it('round-trips a rover’s float32 state exactly, with both seats', () => {
      const f = Math.fround;
      const sent = [
        rover(0, { driver: 3, rider: 15 }),
        // Angles as they are, not in 65536ths of a turn: just under a turn, a hair, a negative one.
        rover(1, { yaw: f(2 * Math.PI - 1e-6), pitch: f(1e-7), roll: f(-1.2345678), rider: 0 }),
        rover(2, { x: f(-299.99), y: f(1e9), z: f(1e-30), vx: -0, steer: f(0.55), driver: 254 }),
      ];
      // No value survives the fixed points of the rest of the frame: 1/32 m, 1/10000 rad, a u16 turn.
      for (const k of ROVER_F) {
        for (const q of [32, 10000, 32768 / Math.PI]) {
          expect(Math.round(sent[0][k] * q) / q, k).not.toBe(sent[0][k]);
        }
      }
      const buf = encodeSnapshot(snap(sent, 2));
      const back = decodeSnapshot(buf)!.rovers!;
      expect(back).toEqual(sent);
      expect(Object.is(back[2].vx, -0)).toBe(true);
      // The block follows the players: thirteen big-endian float32 in order, then the two seats.
      const v = new DataView(buf);
      sent.forEach((r, i) => {
        const o = SNAP_HEAD + 2 * SNAP_PLAYER + i * SNAP_ROVER;
        expect(ROVER_F.map((_, j) => v.getFloat32(o + 4 * j))).toEqual(ROVER_F.map(k => r[k]));
        expect([v.getUint8(o + 52), v.getUint8(o + 53)]).toEqual([r.driver, r.rider]);
      });
      // The match comes after the last seat and the three bytes of the kind and health, the wreck
      // and the missiles (a whole rover's: its health, 0, 0): no captures, 480 s.
      const last = SNAP_HEAD + 2 * SNAP_PLAYER + 2 * SNAP_ROVER + 52;
      expect(bytes(buf).slice(last, last + 9)).toEqual([
        ...[254, NOBODY, VEHICLE.HP, 0, 0],
        ...[0, 0, 0x01, 0xe0],
      ]);
      // A float64 goes to its nearest float32, no further.
      const [r] = decodeSnapshot(
        encodeSnapshot(snap([rover(0, { yaw: 4.2, wy: 1 / 3 })])),
      )!.rovers!;
      expect([r.yaw, r.wy]).toEqual([f(4.2), f(1 / 3)]);
    });

    it('carries a ship: its kind and health, its wreck time in fours rounded up, its missiles', () => {
      const sent = [
        rover(0, { driver: 3, ship: true, hp: 7, wreck: 0, nades: 4 }),
        rover(1, { ship: true, hp: 0, wreck: 297, nades: 0 }),
        rover(2),
      ];
      const back = decodeSnapshot(encodeSnapshot(snap(sent, 2)))!.rovers!;
      expect(back[0]).toEqual(sent[0]);
      expect(back[1]).toEqual({ ...sent[1], wreck: 300 });
      expect(back[2].ship).toBeUndefined();
      const v = new DataView(encodeSnapshot(snap(sent, 2)));
      const o = SNAP_HEAD + 2 * SNAP_PLAYER;
      expect([v.getUint8(o + 54), v.getUint8(o + 55), v.getUint8(o + 56)]).toEqual([128 | 7, 0, 4]);
    });

    it('carries a rover’s health and its wreck’s time in the same two bytes, and adds none', () => {
      expect(SNAP_ROVER).toBe(57);
      const sent = [
        rover(0, { hp: 3 }),
        rover(1, { hp: 0, wreck: VEHICLE.WRECK }),
        rover(2, { hp: 0, wreck: 1 }),
      ];
      const buf = encodeSnapshot(snap(sent, 1));
      expect(buf.byteLength).toBe(
        SNAP_HEAD +
          SNAP_PLAYER +
          3 * SNAP_ROVER +
          SNAP_MATCH +
          2 +
          SNAP_ZONE +
          SNAP_BOSS +
          SNAP_ASSAULT,
      );
      const back = decodeSnapshot(buf)!.rovers!;
      expect(back.map(r => [r.hp, r.wreck, r.ship])).toEqual([
        [3, 0, undefined],
        [0, VEHICLE.WRECK, undefined],
        // The last ticks still read as a wreck: rounded up to the wire's four.
        [0, 4, undefined],
      ]);
      const v = new DataView(buf);
      const at = (i: number) => SNAP_HEAD + SNAP_PLAYER + i * SNAP_ROVER + 54;
      expect([0, 1, 2].map(i => [0, 1, 2].map(j => v.getUint8(at(i) + j)))).toEqual([
        [3, 0, 0],
        [0, VEHICLE.WRECK / 4, 0],
        [0, 1, 0],
      ]);
      // A state that says nothing of its health is whole.
      const bare = rover(0);
      delete bare.hp;
      delete bare.wreck;
      expect(decodeSnapshot(encodeSnapshot(snap([bare])))!.rovers![0]).toMatchObject({
        hp: VEHICLE.HP,
        wreck: 0,
      });
    });

    it('carries rovers, balls and sixteen players together', () => {
      const sent = snap(
        [0, 1, 2, 3].map(k => rover(k, { driver: k, rider: 15 - k })),
        16,
        {
          score: [2, 1],
          flags: [{ ...IDLE.flags[0], state: FLAG.CARRIED, by: 15 }, lying],
          balls: [ball, { ...ball, id: 10, burst: true }, { ...ball, id: 11, by: 15 }],
        },
      );
      const buf = encodeSnapshot(sent);
      expect(bytes(buf).slice(3, 5)).toEqual([16, 4]);
      expect(buf.byteLength).toBe(
        SNAP_HEAD +
          16 * SNAP_PLAYER +
          4 * SNAP_ROVER +
          SNAP_MATCH +
          2 +
          8 +
          SNAP_ZONE +
          SNAP_BOSS +
          SNAP_ASSAULT +
          1 +
          3 * SNAP_BALL,
      );
      const back = decodeSnapshot(buf)!;
      expect(back.players.map(p => p.id)).toEqual(sent.players.map(p => p.id));
      expect(back.players[15]).toMatchObject({ id: 15, x: Math.fround(12.3), ack: 1234 });
      expect(back.rovers).toEqual(sent.rovers);
      expect([back.score, back.flags]).toEqual([sent.score, sent.flags]);
      expect(back.balls!.map(b => [b.id, b.by, b.burst, b.x, b.dz])).toEqual(
        sent.balls!.map(b => [b.id, b.by, b.burst, b.x, b.dz]),
      );
    });

    it('rejects a frame cut in a rover, and a rover count that does not fit the length', () => {
      const ok = encodeSnapshot(snap([rover(0), rover(1)], 2));
      expect(decodeSnapshot(ok)!.rovers).toHaveLength(2);
      for (let n = SNAP_HEAD; n < ok.byteLength; n++) {
        expect(decodeSnapshot(ok.slice(0, n)), `cut at ${n}`).toBeNull();
      }
      expect(decodeSnapshot(new Uint8Array([...bytes(ok), 0]).buffer)).toBeNull();
      // One rover more or fewer than the bytes hold, none at all, and a rover counted as a player.
      for (const count of [
        [2, 3],
        [2, 1],
        [2, 0],
        [3, 1],
        [2, 7],
      ]) {
        const bad = new Uint8Array(ok.slice(0));
        bad.set(count, 3);
        expect(decodeSnapshot(bad.buffer), `count ${count}`).toBeNull();
      }
      // A rover's worth of bytes with no count for it.
      const bare = encodeSnapshot(snap(undefined, 2));
      const fat = new Uint8Array([...bytes(bare), ...new Array<number>(SNAP_ROVER).fill(1)]);
      expect(decodeSnapshot(fat.buffer)).toBeNull();
    });
  });
});
