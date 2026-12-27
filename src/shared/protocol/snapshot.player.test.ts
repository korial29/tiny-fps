import { DRAW_TICKS, PUSH_TICKS } from '../gun/stow';
import { describe, expect, it } from 'vitest';
import { MAX_ROVERS, SNAP_HEAD } from './constants';
import { decodeSnapshot } from './decode';
import { encodeSnapshot } from './encode';
import {
  AIR_JUMPS,
  COYOTE_TICKS,
  DASH_COOLDOWN,
  HARD_TICKS,
  JUMP_BUFFER_TICKS,
  ROLL_TICKS,
  ROLL_WINDOW,
  SLIDE_TICKS,
  STUMBLE_TICKS,
} from '../constants/movement';
import { CUTS, GUARD_DOWN, GUARD_REST, SHOCK_TICKS } from '../constants/blade';
import {
  AMMO_MAX,
  DOWN_TICKS,
  GUN_COOLDOWN,
  GUN_MAG,
  GUN_RELOAD,
  RAIL_CAP,
  RAIL_MAX,
  RAIL_RELOAD,
  RIFLE_CLIP,
  RIFLE_COOL,
  RIFLE_MAX,
  RIFLE_RELOAD,
  RAIL_TICKS,
} from '../constants/guns';
import { ARMOR_MAX, HP_MAX } from '../constants/health';
import { FLAK_LOAD, FLAK_MAX } from '../flak/constants';
import { MAX_PLAYERS } from '../constants/core';
import { MAPS } from '../maps';
import { CUT, FALL, KEY, LIMB, MODE, NOBODY, SIDE } from '../types';
import { onFloor } from '../physics/state';
import { felled } from '../gun';
import { IDLE } from '../../../test/teams';
import { bytes, player, rover } from '../../../test/snapshot';

describe('snapshot frame', () => {
  it('carries USE held beside jump and dash', () => {
    const all = {
      railed: true,
      inRail: true,
      zapping: true,
      rifled: true,
      inRifle: true,
      hot: true,
    };
    for (let k = 0; k < 8; k++) {
      const held = (k & 1 && KEY.JUMP) | (k & 2 && KEY.DASH) | (k & 4 && KEY.USE);
      for (const flags of [{}, all]) {
        const p = player(k, { held, coyote: 7, buffer: 7, ...flags });
        const buf = encodeSnapshot({ tick: 0, players: [p, player(9)], ...IDLE });
        // Jump and dash in bits 6 and 7 of the timers, USE in bit 6 of the rail gun's flags.
        expect(bytes(buf)[SNAP_HEAD + 38]).toBe(63 | ((k & 3) << 6));
        expect(bytes(buf)[SNAP_HEAD + 53]).toBe((flags === all ? 63 : 0) | (k & 4 ? 64 : 0));
        const [a, b] = decodeSnapshot(buf)!.players;
        expect(a.held).toBe(held);
        expect(a).toMatchObject({ coyote: 7, buffer: 7, ...flags });
        expect([a.hot, a.inRifle]).toEqual([flags === all, flags === all]);
        expect(b.held).toBe(0);
      }
    }
  });

  it('carries the next cut asked for with the katana in hand, where the pistol has its burst', () => {
    for (const [over, want] of [
      [
        { wield: true, chain: true },
        { chain: true, burst: 0 },
      ],
      [
        { wield: true, chain: false },
        { chain: false, burst: 0 },
      ],
      [
        { wield: false, burst: 1 },
        { chain: false, burst: 1 },
      ],
    ]) {
      const p = player(3, { swing: 9, cut: CUT.LEFT, charge: 5, down: 0, ...over });
      const buf = encodeSnapshot({ tick: 0, players: [p], ...IDLE });
      expect(decodeSnapshot(buf)!.players[0]).toMatchObject({ ...want, charge: 5, swing: 9 });
    }
  });

  it('carries the flak shotgun: its shells carried and loaded, in hand, in a rack’s circle, and none without it', () => {
    for (const flak of [-1, 0, 1, 2, 23, FLAK_MAX]) {
      for (let k = 0; k < 4 * (FLAK_LOAD + 1); k++) {
        const shells = Math.min(k % (FLAK_LOAD + 1), Math.max(flak, 0));
        const [flaked, inFlak] = [(k >> 2) % 2 === 1 && flak >= 0, k > 7];
        const p = player(3, { flak, shells, flaked, inFlak });
        const [a] = decodeSnapshot(encodeSnapshot({ tick: 0, players: [p], ...IDLE }))!.players;
        expect(a, `${flak} ${k}`).toMatchObject({ flak, shells, flaked, inFlak });
      }
    }
    // Absent reads none.
    const [a] = decodeSnapshot(encodeSnapshot({ tick: 0, players: [player(3)], ...IDLE }))!.players;
    expect(a).toMatchObject({ flak: -1, shells: 0, flaked: false, inFlak: false });
  });

  it('carries the fall in the charge’s byte while he is down, and the charge while he is up', () => {
    const fell = felled(FALL.STRUCK, -1, 0.3);
    const buf = encodeSnapshot({
      tick: 0,
      players: [player(1, { down: 30, charge: 0, fell }), player(2, { charge: 17, fell })],
      ...IDLE,
    });
    expect(bytes(buf)[SNAP_HEAD + 47]).toBe(fell);
    const [a, b] = decodeSnapshot(buf)!.players;
    expect([a.fell, a.charge, b.fell, b.charge]).toEqual([fell, 0, 0, 17]);
    expect(fell >> 5).toBe(FALL.STRUCK);
  });

  it('carries the pistol’s burst in the charge’s top bits, apart from the charge', () => {
    const buf = encodeSnapshot({
      tick: 0,
      players: [player(1, { charge: 60, burst: 2 }), player(2, { charge: 0, burst: 1 })],
      ...IDLE,
    });
    const [a, b] = decodeSnapshot(buf)!.players;
    expect([a.charge, a.burst, b.charge, b.burst]).toEqual([60, 2, 0, 1]);
  });

  it('carries the grapple: its wait, the point it caught and the flag that bars it', () => {
    const on = { mode: MODE.TOW, tow: 255, biteX: -107.96875, biteY: 752, biteZ: 387, laden: true };
    const players = [player(1, on), player(2)];
    const [a, b] = decodeSnapshot(encodeSnapshot({ tick: 0, players, ...IDLE }))!.players;
    expect(a).toMatchObject(on);
    expect(b).toMatchObject({ tow: 0, biteX: 0, biteY: 0, biteZ: 0, laden: false });
  });

  it('round-trips MODE.RIDE', () => {
    // Seated, the USE that got him in still held, every neighbour of the mode's three bits set.
    const p = player(6, { mode: MODE.RIDE, wall: SIDE.NORTH, jumps: 1, dashes: 1, held: KEY.USE });
    const buf = encodeSnapshot({
      tick: 0,
      players: [p],
      ...IDLE,
      rovers: [rover(0, { rider: 6 })],
    });
    expect(bytes(buf)[SNAP_HEAD + 35]).toBe(MODE.RIDE | (SIDE.NORTH << 3) | 64 | 128);
    const back = decodeSnapshot(buf)!;
    expect(back.players[0]).toMatchObject({
      ...{ mode: MODE.RIDE, ground: false, wall: SIDE.NORTH, jumps: 1, dashes: 1 },
      held: KEY.USE,
    });
    expect(back.rovers![0].rider).toBe(back.players[0].id);
  });

  it('derives ground from the mode: ground, slide and crouch stand on a floor', () => {
    for (const mode of Object.values(MODE)) {
      const buf = encodeSnapshot({
        tick: 0,
        players: [player(1, { mode, ground: false })],
        ...IDLE,
      });
      const stands = onFloor(mode);
      expect([mode, decodeSnapshot(buf)!.players[0].ground]).toEqual([mode, stands]);
    }
  });

  it('round-trips every movement field, and reads the animation fields as 0', () => {
    const f = Math.fround;
    let n = 0;
    for (const mode of Object.values(MODE)) {
      for (const wall of Object.values(SIDE)) {
        const p = player(n % 256, {
          mode,
          wall,
          jumps: n & 1,
          dashes: (n >> 1) & 1,
          t: (n * 37) & 255,
          dash: n % (DASH_COOLDOWN + 1),
          stun: (n * 5) % (STUMBLE_TICKS + 1),
          by: n % MAX_PLAYERS,
          coyote: n % (COYOTE_TICKS + 1),
          buffer: (n * 3) % (JUMP_BUFFER_TICKS + 1),
          held: [0, KEY.JUMP, KEY.DASH, KEY.JUMP | KEY.DASH][n & 3],
          tuck: n % (ROLL_WINDOW + 2),
          draw: n % (PUSH_TICKS + DRAW_TICKS + 1),
          x: f(n * 1.1),
          vx: f(-n * 0.7),
          vz: f(n * 0.3),
          edge: n % 3 ? 0 : f(12.4),
          ev: 77,
          fall: 5,
        });
        n++;
        const [b] = decodeSnapshot(encodeSnapshot({ tick: 0, players: [p], ...IDLE }))!.players;
        const { ev, fall, ground, ...rest } = b;
        expect([ev, fall]).toEqual([0, 0]);
        expect(ground).toBe(onFloor(mode));
        expect(rest).toMatchObject({
          mode,
          wall,
          jumps: p.jumps,
          dashes: p.dashes,
          t: p.t,
          dash: p.dash,
          stun: p.stun,
          by: p.by,
          coyote: p.coyote,
          buffer: p.buffer,
          held: p.held,
          tuck: p.tuck,
          draw: p.draw,
          x: p.x,
          vx: p.vx,
          vz: p.vz,
          edge: p.edge,
        });
      }
    }
  });

  it('keeps every timer within the bits it has on the wire', () => {
    // 3 bits for the coyote and buffer ticks, 1 for the jumps, 6 for the dash and the stumble, 8 for the time in mode.
    expect(COYOTE_TICKS).toBeLessThanOrEqual(7);
    expect(JUMP_BUFFER_TICKS + 1).toBeLessThanOrEqual(7);
    expect(AIR_JUMPS).toBeLessThanOrEqual(1);
    expect(DASH_COOLDOWN).toBeLessThanOrEqual(63);
    expect(STUMBLE_TICKS).toBeLessThanOrEqual(63);
    // A byte for the roll's window; the time in a roll or a hard landing is the mode's.
    expect(ROLL_WINDOW + 1).toBeLessThanOrEqual(255);
    expect(Math.max(ROLL_TICKS, HARD_TICKS)).toBeLessThanOrEqual(255);
    // The id of a tackler is 4 bits.
    expect(MAX_PLAYERS).toBeLessThanOrEqual(16);
    // A byte of players, one of rovers, and NOBODY is no player's id.
    expect(MAX_PLAYERS).toBeLessThanOrEqual(255);
    expect(MAX_ROVERS).toBe(15);
    for (const def of Object.values(MAPS)) {
      expect(def.rovers?.length ?? 0).toBeLessThanOrEqual(MAX_ROVERS);
    }
    expect(NOBODY).toBeGreaterThanOrEqual(MAX_PLAYERS);
    expect(NOBODY).toBeLessThanOrEqual(255);
    // The mode is 4 bits (3 and bit 6 of foe), DANGLE the last value.
    expect(Math.max(...Object.values(MODE))).toBe(MODE.VAULT);
    expect(MODE.VAULT).toBeLessThanOrEqual(15);
    expect(Object.keys(SIDE).length).toBeLessThanOrEqual(8);
    // A slide, a wall-run and a climb end long before t saturates, and the key bits are fifteen.
    expect(SLIDE_TICKS).toBeLessThan(255);
    expect(Math.max(...Object.values(KEY))).toBeLessThanOrEqual(0x8000);
    // The guard and its rest go in the charge's 6 bits.
    expect(GUARD_DOWN + GUARD_REST).toBeLessThanOrEqual(63);
    expect(Math.max(GUN_RELOAD, RAIL_RELOAD, RIFLE_RELOAD)).toBeLessThan(128);
    // The rifle's rounds plus one, its cell and its cooldown (the gun's 3 bits).
    expect(Math.max(RIFLE_MAX + 1, RIFLE_CLIP, RIFLE_RELOAD)).toBeLessThanOrEqual(255);
    expect(RIFLE_COOL).toBeLessThanOrEqual(7);
    // The battery, the capsule and the swap in a byte each.
    expect(Math.max(GUN_MAG, RAIL_CAP, GUN_RELOAD, RAIL_RELOAD)).toBeLessThanOrEqual(255);
    // The rail gun: its ticks plus one and its drain in a byte.
    expect(RAIL_MAX + 1).toBeLessThanOrEqual(255);
    expect(RAIL_TICKS).toBeLessThanOrEqual(255);
    // The gun: 4 bits for hp (its high bit in foe), 2 for the armour, 4 for cool, 7 for down, 7
    // for ammo with 127 for no gun, PACK_BITS packs.
    expect(HP_MAX).toBeLessThanOrEqual(15);
    expect(ARMOR_MAX).toBeLessThanOrEqual(3);
    // `cool` has 4 bits (its high bit in railing): the pistol cools for 15 (the user, 2026-12-10).
    expect(GUN_COOLDOWN).toBeLessThanOrEqual(15);
    expect(DOWN_TICKS).toBeLessThanOrEqual(127);
    expect(AMMO_MAX).toBeLessThan(127);
    // The katana: a swing's ticks in 6 bits, the cut in 3, a shock inside the stun's 6, the limb in 3.
    expect(Math.max(...Object.values(LIMB))).toBeLessThanOrEqual(7);
    expect(Math.max(...CUTS.map(c => c.ticks))).toBeLessThanOrEqual(63);
    expect(CUTS).toHaveLength(Object.keys(CUT).length);
    expect(Object.keys(CUT).length).toBeLessThanOrEqual(8);
    expect(SHOCK_TICKS).toBeLessThanOrEqual(63);
  });
});
