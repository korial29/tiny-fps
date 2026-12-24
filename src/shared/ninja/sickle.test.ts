// The kusarigama's sickle (hook.ts, room/sickle.ts): its sweeps on FIRE, and its own strike on a foe
// the chain has pulled in.
import { describe, expect, it } from 'vitest';
import { duo } from '../../../test/teams';
import { STRIKE, step } from '../gun';
import { KITS, ROLE } from '../kit';
import { STILL, spawn } from '../physics';
import { encodeInput } from '../protocol/input';
import type { Flying } from '../plasma';
import { Room } from '../room';
import { KEY, LIMB, TEX } from '../types';
import type { Conn, PlayerState } from '../types';
import { build } from '../world';
import type { Brush, WorldDef } from '../world';
import { PLAYER_R } from '../constants/core';
import { HP_MAX } from '../constants/health';
import {
  HOOKED,
  HOOK_AWAY,
  HOOK_BACK,
  HOOK_COOL,
  HOOK_CUT,
  HOOK_GRIP,
  HOOK_HP,
  HOOK_STUN,
  HOOK_WIND,
  REAP,
} from './constants';
import { reaping } from './hook';

const { FIRE, SPECIAL, RAIL, BLADE } = KEY;
/** Facing +x. */
const EAST = -Math.PI / 2;
const FLAT: WorldDef = {
  brushes: [{ min: [-100, -5, -100], max: [100, 1, 100], top: TEX.TILE, side: TEX.BRICK }],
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
};

describe('the kusarigama’s sweeps', () => {
  const world = build(FLAT);
  const go = (p: PlayerState, keys: number) =>
    step(p, { seq: 0, keys, yaw: EAST, pitch: 0 }, world, 0, true, [], KITS[ROLE.NINJA]);
  const ninja = (over: Partial<PlayerState> = {}) =>
    Object.assign(spawn(0, world, 0, 0, KITS[ROLE.NINJA]), { rail: 0, cap: 1 }, over);
  /** The steps of `n` that strike `what`, the keys of step k `keys(k)`. */
  const run = (p: PlayerState, n: number, keys: (k: number) => number, what: number = STRIKE.CUT) =>
    Array.from({ length: n }, (_, k) => go(p, RAIL | keys(k))).flatMap((s, k) =>
      s === what ? [k] : [],
    );

  it('strike on the click, then each REAP.ticks while FIRE is held', () => {
    const one = ninja();
    expect(run(one, 200, k => (k ? 0 : FIRE))).toEqual([0]);
    expect([one.charge, one.burst, one.cap]).toEqual([0, 0, 1]);
    const held = run(ninja(), 200, () => FIRE);
    expect(held).toEqual([0, 1, 2, 3, 4].map(n => n * REAP.ticks));
    // Clicking faster gains nothing.
    expect(run(ninja(), 200, k => (k & 1 ? 0 : FIRE))).toEqual(held);
  });

  it('do not strike faster by swapping weapons', () => {
    const p = ninja();
    const hits = Array.from({ length: 60 }, (_, k) => go(p, k & 1 ? BLADE : RAIL | FIRE));
    expect(hits.filter(s => s === STRIKE.CUT).length).toBeLessThanOrEqual(60 / REAP.cool);
  });

  it('give way to the hook, whose chain they wait for, long before it is ready again', () => {
    const p = ninja();
    // Held all along; SPECIAL on the step after the first sweep's click.
    const keys = (k: number) => FIRE | (k === 1 ? SPECIAL : 0);
    const thrown = run(structuredClone(p), 200, keys, STRIKE.SHOT);
    expect(thrown).toEqual([1 + HOOK_WIND]);
    // The click's own strike, then none before the chain is back.
    const [first, next] = run(p, 200, keys);
    expect([first, next]).toEqual([0, thrown[0] + HOOK_AWAY]);
    expect(HOOK_AWAY).toBeLessThan(HOOK_COOL * 0.6);
  });

  it('are dropped on a swap to the katana', () => {
    const p = ninja();
    run(p, 4, () => FIRE);
    expect(reaping(p)).toBe(4);
    expect(go(p, BLADE)).toBe(STRIKE.NONE);
    expect([p.charge, p.burst, p.wield]).toEqual([0, 0, true]);
  });
});

describe('the kusarigama’s sickle through the room', () => {
  /** A ninja at the middle looking east, and a foe at each of `at`. */
  const fight = (at: Partial<PlayerState>[], brushes: Brush[] = []) => {
    const room = new Room({}, { ...FLAT, brushes: [...FLAT.brushes, ...brushes] });
    const conns: Conn[] = [0, ...at].map(() => ({ send: () => {} }));
    const [p, ...foes] = conns.map((c, k) => {
      room.connect(c);
      const role = k ? ROLE.MARINE : ROLE.NINJA;
      room.receive(c, JSON.stringify({ t: 'join', name: `p${k}`, role }));
      const peer = room['peers'].get(c)!;
      peer.info.team = +!!k as 0 | 1;
      return peer.state;
    });
    Object.assign(p, STILL, { x: 0, y: 1, z: 0, rail: 0, cap: 1, ground: true });
    foes.forEach((f, k) =>
      Object.assign(f, STILL, { y: 1, z: 0, yaw: -EAST, ground: true, armor: 0, ...at[k] }),
    );
    let seq = 0;
    const tick = (keys: number) => {
      conns.forEach((c, n) =>
        room.receive(
          c,
          encodeInput({
            seq,
            keys: n ? 0 : keys,
            yaw: n ? -EAST : EAST,
            pitch: 0,
            view: room['ticks'],
          }),
        ),
      );
      seq++;
      room.tick();
    };
    return { room, p, foes, tick };
  };
  const lost = (f: PlayerState) => HP_MAX - f.hp;

  it('reaps every foe all round him, once a sweep, with no stumble', () => {
    const d = fight([{ x: 2 }, { x: -3 }, { x: 0, z: 2.5 }, { x: 0, z: -1 }]);
    for (let k = 0; k < REAP.ticks; k++) {
      d.tick(RAIL | FIRE);
    }
    expect(d.foes.map(lost)).toEqual([1, 1, 1, 1]);
    expect(d.foes.map(f => f.stun)).toEqual([0, 0, 0, 0]);
    expect(d.p.hits).toBe(1);
    for (let k = 0; k < REAP.ticks; k++) {
      d.tick(RAIL | FIRE);
    }
    // The half point each sweep leaves counts toward the next (Room.tally()).
    expect(d.foes.map(lost)).toEqual([3, 3, 3, 3]);
  });

  it('reaps as far as its reach, and through no wall', () => {
    const edge = REAP.reach + PLAYER_R;
    const wall = { min: [-1.5, 1, -2], max: [-1, 5, 2], top: TEX.TILE, side: TEX.BRICK } as Brush;
    const d = fight([{ x: edge - 0.05 }, { x: 0, z: edge + 0.05 }, { x: -2.5 }], [wall]);
    for (let k = 0; k < REAP.ticks; k++) {
      d.tick(RAIL | FIRE);
    }
    expect(d.foes.map(lost)).toEqual([Math.floor(REAP.hp), 0, 0]);
  });

  it('strikes the foe it has hooked as he arrives, on its own, and lets him go', () => {
    for (const x of [3, 6, 8, 11]) {
      const d = fight([{ x }]);
      const [foe] = d.foes;
      let free = 0;
      for (let k = 0; k < HOOK_WIND + HOOK_COOL; k++) {
        const was = foe.hp;
        d.tick(RAIL | (k ? 0 : SPECIAL));
        if (was - foe.hp === HOOK_CUT.hp) {
          expect(Math.hypot(foe.x - d.p.x, foe.z - d.p.z)).toBeLessThan(HOOK_CUT.reach);
          expect(foe.stun).toBeLessThanOrEqual(HOOK_STUN);
          free = k;
        }
      }
      expect(free, `from ${x} m`).toBeGreaterThan(0);
      expect(lost(foe), `from ${x} m`).toBe(HOOK_HP + HOOK_CUT.hp);
      expect([foe.stun, foe.lost ?? 0]).toEqual([0, LIMB.NONE]);
    }
  });

  it('cuts off the head of a foe that strike kills, and no other’s', () => {
    for (const [hp, limb] of [
      [HOOK_HP + HOOK_CUT.hp, LIMB.HEAD],
      [HOOK_HP + 1, LIMB.HEAD],
      // The chain leaves him his last point: the sickle takes it.
      [HOOK_HP, LIMB.HEAD],
      [1, LIMB.HEAD],
    ]) {
      const d = fight([{ x: 6, hp }]);
      for (let k = 0; k < HOOK_WIND + 60; k++) {
        d.tick(RAIL | (k ? 0 : SPECIAL));
      }
      expect(d.foes[0].down).toBeGreaterThan(0);
      expect(d.foes[0].lost).toBe(limb);
    }
  });

  it('has the chain back in hand by HOOK_AWAY, and lets go of a foe caught on the way if he reaps then', () => {
    const out = (d: ReturnType<typeof fight>) =>
      (d.room['balls'] as Flying[]).some(b => b.power === HOOKED || b.power === HOOK_BACK);
    for (const x of [3, 11.5, 20]) {
      const d = fight([{ x }]);
      for (let k = 0; k <= HOOK_WIND + HOOK_AWAY; k++) {
        d.tick(RAIL | (k ? 0 : SPECIAL));
      }
      expect(out(d), `from ${x} m`).toBe(false);
    }
    // Hooked past a low wall he is pulled against.
    const d = fight(
      [{ x: 11 }],
      [{ min: [7, 1, -9], max: [7.5, 2, 9], top: TEX.TILE, side: TEX.BRICK } as Brush],
    );
    for (let k = 0; k <= HOOK_WIND + HOOK_AWAY + 2; k++) {
      d.tick(RAIL | (k ? FIRE : SPECIAL));
    }
    expect(reaping(d.p)).toBeGreaterThan(0);
    expect(out(d)).toBe(false);
    expect(lost(d.foes[0])).toBe(HOOK_HP);
  });

  it('never lets his stumble go up again once he is hooked, and keeps it in the wire’s 6 bits', () => {
    expect(HOOK_GRIP).toBeLessThanOrEqual(63);
    const d = fight([{ x: 11.5 }]);
    let last = 0;
    let ups = 0;
    for (let k = 0; k < 130; k++) {
      d.tick(RAIL | (k ? 0 : SPECIAL));
      ups += +(d.foes[0].stun > last);
      last = d.foes[0].stun;
    }
    expect([ups, last]).toEqual([1, 0]);
  });
});
