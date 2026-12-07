// The kusarigama (hook.ts, room/hook.ts): its trigger, and through the room what its chain does.
import { describe, expect, it } from 'vitest';
import { duo } from '../../../test/teams';
import { createPredictor } from '../../client/play/predict';
import { CUTS } from '../constants/blade';
import { STRIKE, step } from '../gun';
import { KITS, ROLE } from '../kit';
import { STILL, spawn } from '../physics';
import { launch } from '../plasma';
import type { Flying } from '../plasma';
import { encodeInput } from '../protocol/input';
import { decodeSnapshot } from '../protocol/decode';
import { Room } from '../room';
import { FLAG, KEY, MODE, TEX } from '../types';
import type { Conn, PlayerState } from '../types';
import { build } from '../world';
import type { Brush, WorldDef } from '../world';
import {
  HOOK,
  HOOKED,
  HOOK_BACK,
  HOOK_COOL,
  HOOK_CUT,
  HOOK_HP,
  HOOK_NEAR,
  HOOK_RANGE,
  HOOK_STUN,
  HOOK_WIND,
} from './constants';

const { SPECIAL, RAIL, BLADE, FORWARD } = KEY;
/** Facing +x. */
const EAST = -Math.PI / 2;
const box = (min: Brush['min'], max: Brush['max']): Brush => ({
  min,
  max,
  top: TEX.TILE,
  side: TEX.BRICK,
});
const arena = (brushes = [box([-100, -5, -100], [100, 1, 100])]): WorldDef => ({
  brushes,
  teams: [
    { ...duo([[0, 1, 0, EAST]])[0], base: [-60, 1, 4] },
    { ...duo([[40, 1, 0, EAST]])[1], base: [60, 1, 4] },
  ],
  floor: -20,
  sun: { dir: [0, 1, 0], color: [1, 1, 1] },
  sky: [
    [0, 0, 1],
    [1, 1, 1],
  ],
});
const FLAT = arena();

describe('the kusarigama’s trigger', () => {
  const world = build(FLAT);
  const go = (p: PlayerState, keys: number) =>
    step(p, { seq: 0, keys, yaw: EAST, pitch: 0 }, world, 0, true, [], KITS[ROLE.NINJA]);
  const ninja = () => Object.assign(spawn(0, world, 0, 0, KITS[ROLE.NINJA]), { rail: 0, cap: 1 });

  it('throws its chain on SPECIAL at the end of the wind-up, and again two seconds later, with nothing to run out of', () => {
    const p = ninja();
    const at: number[] = [];
    for (let k = 0; k < 400; k++) {
      if (go(p, RAIL | SPECIAL) === STRIKE.SHOT) {
        at.push(k);
        expect(launch(p)).toMatchObject({ power: HOOK, left: HOOK_RANGE, dx: 1 });
      }
    }
    expect(at).toEqual([0, 1, 2, 3].map(n => HOOK_WIND + n * 120));
    expect(HOOK_WIND + HOOK_COOL).toBe(120);
  });

  it('gets its chain back with the katana in hand', () => {
    const p = ninja();
    for (let k = 0; k <= HOOK_WIND; k++) {
      go(p, RAIL | (k ? 0 : SPECIAL));
    }
    expect([p.cap, p.rail]).toEqual([0, HOOK_COOL]);
    for (let k = 0; k < HOOK_COOL; k++) {
      go(p, BLADE);
    }
    expect([p.cap, p.rail, p.wield]).toEqual([1, 0, true]);
  });

  it('drops a wind-up on a swap', () => {
    const p = ninja();
    go(p, RAIL | SPECIAL);
    go(p, BLADE);
    for (let k = 0; k < 60; k++) {
      expect(go(p, RAIL)).toBe(STRIKE.NONE);
    }
    expect([p.cap, p.charge]).toEqual([1, 0]);
  });
});

describe('the kusarigama’s chain through the room', () => {
  /** A ninja at the middle looking east, and a foe `at`. */
  const duel = (def = FLAT, at: Partial<PlayerState> = { x: 10 }, role: number = ROLE.MARINE) => {
    const room = new Room({}, def);
    const bins: ArrayBuffer[] = [];
    const conns: Conn[] = [
      { send: () => {} },
      { send: d => typeof d !== 'string' && bins.push(d) },
    ];
    const [p, foe] = conns.map((c, k) => {
      room.connect(c);
      room.receive(c, JSON.stringify({ t: 'join', name: `p${k}`, role: k ? role : ROLE.NINJA }));
      return room['peers'].get(c)!.state;
    });
    Object.assign(p, STILL, { x: 0, y: 1, z: 0, rail: 0, cap: 1, ground: true });
    Object.assign(foe, STILL, { y: 1, z: 0, yaw: -EAST, ground: true, armor: 0, ...at });
    let seq = 0;
    const tick = (keys: number = RAIL, foeKeys = 0, pitch = 0) => {
      [keys, foeKeys].forEach((k, n) =>
        room.receive(
          conns[n],
          encodeInput({
            seq,
            keys: k,
            yaw: n ? -EAST : EAST,
            pitch: n ? 0 : pitch,
            view: room['ticks'],
          }),
        ),
      );
      seq++;
      room.tick();
    };
    /** The kinds of the balls seen over a throw and `n` ticks after. */
    const cast = (n = 90, foeKeys = 0, pitch = 0) => {
      const seen = new Set<number>();
      for (let k = 0; k < HOOK_WIND + n; k++) {
        tick(RAIL | (k ? 0 : SPECIAL), foeKeys, pitch);
        (room['balls'] as Flying[]).forEach(b => seen.add(b.power!));
      }
      return [...seen];
    };
    return { room, p, foe, tick, cast, bins, hp: foe.hp };
  };
  const apart = (a: PlayerState, b: PlayerState) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

  it('hooks a foe, pulls him within reach of every katana cut and strikes him', () => {
    const reach = Math.min(...CUTS.slice(0, 4).map(c => c.reach));
    for (const x of [3, 6, 11]) {
      const d = duel(FLAT, { x });
      expect(d.cast()).toEqual([HOOK, HOOKED, HOOK_BACK]);
      expect(d.hp - d.foe.hp).toBe(HOOK_HP + HOOK_CUT.hp);
      expect(apart(d.p, d.foe), `from ${x} m`).toBeLessThan(reach);
      expect(apart(d.p, d.foe), `from ${x} m`).toBeGreaterThan(HOOK_NEAR - 0.8);
      expect(d.room['balls']).toEqual([]);
    }
  });

  it('pulls a marine or a xenomorph who runs away and jumps', () => {
    for (const role of [ROLE.MARINE, ROLE.XENO]) {
      const d = duel(FLAT, { x: 8 }, role);
      while (!d.foe.stun) {
        d.tick(RAIL | (d.p.charge || !d.p.cap ? 0 : SPECIAL));
      }
      let near = Infinity;
      for (let k = 0; k < 45; k++) {
        d.tick(RAIL, KEY.BACK | (k & 1 ? KEY.JUMP : 0));
        near = Math.min(near, apart(d.p, d.foe));
      }
      expect(near).toBeLessThan(HOOK_CUT.reach);
    }
  });

  it('comes back empty from the end of its range and from a wall it cannot hold', () => {
    const far = duel(FLAT, { x: HOOK_RANGE + 2 });
    expect(far.cast()).toEqual([HOOK, HOOK_BACK]);
    const wall = duel(arena([...FLAT.brushes, { ...box([4, 1, -5], [4.5, 5, 5]), slick: true }]), {
      x: 7,
    });
    expect(wall.cast()).toEqual([HOOK, HOOK_BACK]);
    for (const d of [far, wall]) {
      expect([d.foe.hp, d.foe.stun]).toEqual([d.hp, 0]);
      expect(d.room['balls']).toEqual([]);
    }
  });

  it('never pulls him through a wall that comes between: he stops on it and is let go', () => {
    // A wall the ninja steps behind once the hook is in.
    const d = duel(arena([...FLAT.brushes, box([4, 1, -9], [4.5, 6, -1])]), { x: 10 });
    while (!d.foe.stun) {
      d.tick(RAIL | (d.p.charge || !d.p.cap ? 0 : SPECIAL));
    }
    Object.assign(d.p, { z: -5 });
    Object.assign(d.foe, { z: -5 });
    for (let k = 0; k < 90; k++) {
      d.tick();
      expect(d.foe.x).toBeGreaterThan(4.5);
    }
    expect([d.foe.stun, d.room['balls'].length]).toEqual([0, 0]);
  });

  it('pulls him across a gap between two roofs, and up onto a higher one', () => {
    const gap = duel(arena([box([-9, -5, -9], [3, 1, 9]), box([7, -5, -9], [30, 1, 9])]), {
      x: 10,
    });
    gap.cast(80);
    expect(gap.foe).toMatchObject({ y: 1, mode: MODE.GROUND });
    expect(apart(gap.p, gap.foe)).toBeLessThan(2.4);
    const up = duel(arena([box([-9, -5, -9], [1, 4, 9]), box([1, -5, -9], [30, 1, 9])]), { x: 7 });
    Object.assign(up.p, { y: 4 });
    up.cast(80, 0, -0.45);
    expect(up.foe.y).toBeCloseTo(4, 3);
  });

  it('makes a carrier drop the flag', () => {
    const d = duel();
    Object.assign(d.room['ctf'].flags[0], { state: FLAG.CARRIED, by: d.foe.id });
    d.cast(20);
    expect(d.room['ctf'].flags[0].state).toBe(FLAG.DROPPED);
  });

  it('lets him go when the ninja goes down', () => {
    const d = duel();
    while (!d.foe.stun) {
      d.tick(RAIL | (d.p.charge || !d.p.cap ? 0 : SPECIAL));
    }
    d.p.down = 60;
    d.tick();
    expect(d.foe.stun).toBeLessThanOrEqual(HOOK_STUN);
    expect(Math.hypot(d.foe.vx, d.foe.vz)).toBe(0);
  });

  it('leaves the hooked player’s own prediction exactly on the host once he is let go', () => {
    const d = duel();
    const pred = createPredictor(build(FLAT));
    pred.you(d.foe.id, 1, ROLE.MARINE);
    let worst = 0;
    for (let k = 0; k < 150; k++) {
      d.tick(RAIL | (k ? 0 : SPECIAL), k > 100 ? FORWARD : 0);
      pred.step({ keys: k > 100 ? FORWARD : 0, yaw: -EAST, pitch: 0 }, (k * 1000) / 60);
      // Each snapshot reaches him 6 ticks late: what he predicted meanwhile is off by the pull alone.
      const late = d.bins.shift();
      if (late && k > 6) {
        pred.snapshot(decodeSnapshot(late)!, (k * 1000) / 60);
      }
      const me = pred.me(1);
      worst = Math.max(worst, me ? apart(me, d.foe) : 0);
    }
    for (const b of d.bins) {
      pred.snapshot(decodeSnapshot(b)!, 2500);
    }
    const me = pred.me(1)!;
    expect([me.x, me.y, me.z, me.stun]).toEqual([d.foe.x, d.foe.y, d.foe.z, d.foe.stun]);
    expect(worst).toBeLessThan(4);
  });
});
