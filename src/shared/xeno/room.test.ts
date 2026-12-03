import { describe, expect, it } from 'vitest';
import { IDLE } from '../../../test/teams';
import {
  ARMOR_MAX,
  BLOW,
  GLORY_DASH,
  GLORY_REACH,
  XENO_FEED,
  GLORY_HP,
  GLORY_TICKS,
  STING,
  TAILS,
  XENO_CLAW,
  HP_MAX,
  POUNCE_HP,
  POUNCE_STUN,
  XENO_HP,
  TAIL_HP,
} from '../constants/health';
import { DASH_COOLDOWN, DASH_TICKS, TACKLE_COOLDOWN } from '../constants/movement';
import { HEAVY_MAX } from '../constants/blade';
import { step } from '../gun';
import { ROLE } from '../kit';
import { ROOFTOPS } from '../map';
import { FRAG } from '../protocol/text';
import { decodeSnapshot } from '../protocol/decode';
import { encodeSnapshot } from '../protocol/encode';
import { Room } from '../room';
import { glory, pouncing } from '../tackle';
import { KEY, LIMB, MODE } from '../types';
import type { Conn, Input, PlayerState } from '../types';
import { build } from '../world';
import { XENO, EAST, WEST, at, box, pit } from '../../../test/xeno';

describe('the xenomorph in a room', () => {
  type Pl = {
    info: { name: string; id: number; team: number };
    state: PlayerState;
    bank?: number;
    tackled: number;
  };
  type Inner = {
    players(): Pl[];
    punch(p: Pl, view?: number): void;
    cut(p: Pl, view?: number): void;
    tackle(p: Pl, view?: number): void;
    heal(players: Pl[]): void;
    apply(p: Pl, input: Input): void;
  };
  const room = (...roles: number[]) => {
    const r = new Room({}, ROOFTOPS);
    const sent: string[] = [];
    roles.forEach((role, k) => {
      const c: Conn = { send: (m: string | ArrayBuffer) => typeof m === 'string' && sent.push(m) };
      r.connect(c);
      r.receive(c, JSON.stringify({ t: 'join', name: `p${k}`, role }));
    });
    const inner = r as unknown as Inner;
    const ps = roles.map((_, k) => inner.players().find(p => p.info.name == `p${k}`)!);
    return { r, inner, ps, sent };
  };
  /** b a metre in front of a, a looking at him (toward -z). */
  const face = (a: PlayerState, b: PlayerState) => {
    Object.assign(a, { x: 20, y: 10, z: 51, yaw: 0, pitch: 0, mode: MODE.GROUND, stun: 0 });
    Object.assign(b, { x: 20, y: 10, z: 50, yaw: Math.PI, pitch: 0, mode: MODE.GROUND, stun: 0 });
  };

  it('never takes a vehicle: E by a rover seats a marine, not the xenomorph (the user, 2026-11-17)', () => {
    const [sx, sy, sz] = ROOFTOPS.teams[0].spawns[0];
    const r = new Room({}, { ...ROOFTOPS, rovers: [[sx + 3, sy, sz, 0]] });
    const conns = [ROLE.XENO, ROLE.MARINE].map((role, k) => {
      const c: Conn = { send: () => {} };
      r.connect(c);
      r.receive(c, JSON.stringify({ t: 'join', name: `p${k}`, role }));
      return c;
    });
    const inner = r as unknown as Inner;
    const ps = [0, 1].map(k => inner.players().find(p => p.info.name == `p${k}`)!);
    for (const [k, p] of ps.entries()) {
      Object.assign(p.state, { x: sx + 1.5, y: sy, z: sz, mode: MODE.GROUND, stun: 0 });
      p.bank = 99;
      inner.apply(p, { seq: 1, keys: KEY.USE, yaw: 0, pitch: 0 });
      expect(p.state.mode === MODE.RIDE).toBe(k == 1);
    }
    expect(conns).toHaveLength(2);
  });

  it('spawns with its own health, and the marine with his', () => {
    const { ps } = room(ROLE.XENO, ROLE.MARINE);
    expect([ps[0].state.hp, ps[1].state.hp]).toEqual([XENO_HP, HP_MAX]);
  });

  it('takes XENO_CLAW a swipe, never stuns, and frags with its own kind', () => {
    const { inner, ps, sent } = room(ROLE.XENO, ROLE.MARINE);
    const [x, m] = ps;
    face(x.state, m.state);
    x.state.cut = BLOW.CLAW_L;
    inner.punch(x);
    expect([m.state.hp, m.state.stun]).toEqual([HP_MAX - XENO_CLAW, 0]);
    // The user, 2026-11-16: two swipes were a kill; a marine with no armour takes four.
    let swipes = 1;
    while (!m.state.down && swipes < 10) {
      x.state.cut = x.state.cut === BLOW.CLAW_L ? BLOW.CLAW_R : BLOW.CLAW_L;
      inner.punch(x);
      swipes++;
    }
    expect(swipes).toBe(4);
    const frag = sent.map(s => JSON.parse(s)).find(s => s.t == 'frag');
    expect(frag).toMatchObject({ by: x.info.id, who: m.info.id, how: FRAG.CLAW });
  });

  it('strikes with its tail as hard as it charged, never a kill on a fresh marine; the spin all round it', () => {
    // The user, 2026-11-16, after Aliens versus Predator: let go at once it takes little, a full
    // charge much, and none of it puts a marine with full health down.
    const lost = (charge: number, armor = 0) => {
      const r = room(ROLE.XENO, ROLE.MARINE);
      const [a, b] = r.ps;
      face(a.state, b.state);
      b.state.armor = armor;
      Object.assign(a.state, { cut: STING.STAB, swing: 1, heavy: charge > 0, charge });
      r.inner.cut(a);
      return [HP_MAX - b.state.hp, armor - b.state.armor, +(b.state.down > 0)];
    };
    expect(lost(0)).toEqual([TAIL_HP[0], 0, 0]);
    expect(lost(HEAVY_MAX / 2)).toEqual([(TAIL_HP[0] + TAIL_HP[1]) / 2, 0, 0]);
    expect(lost(HEAVY_MAX)).toEqual([TAIL_HP[1], 0, 0]);
    expect(TAIL_HP[1]).toBeLessThan(HP_MAX);
    // His armour takes it first.
    expect(lost(HEAVY_MAX, ARMOR_MAX)).toEqual([TAIL_HP[1] - ARMOR_MAX, ARMOR_MAX, 0]);
    // Out of a stab's reach, no; the charged one reaches further.
    const reach = TAILS[STING.STAB].reach;
    const far = (heavy: boolean) => {
      const r = room(ROLE.XENO, ROLE.MARINE);
      const [a, b] = r.ps;
      face(a.state, b.state);
      b.state.z = a.state.z - reach - 0.3 - 0.4;
      Object.assign(a.state, { cut: STING.STAB, swing: 1, heavy, charge: +heavy * HEAVY_MAX });
      r.inner.cut(a);
      return b.state.hp < HP_MAX;
    };
    expect([far(false), far(true)]).toEqual([false, true]);
    // A foe behind it: the lash misses him, the spin does not; no special kills either.
    const behind = (cut: number) => {
      const r = room(ROLE.XENO, ROLE.MARINE);
      const [a, b] = r.ps;
      face(a.state, b.state);
      b.state.z = a.state.z + 1.5;
      Object.assign(a.state, { cut, swing: 1 });
      r.inner.cut(a);
      return HP_MAX - b.state.hp;
    };
    expect([behind(STING.LASH), behind(STING.SPIN)]).toEqual([0, TAILS[STING.SPIN].hp]);
    expect(Math.max(TAILS[STING.SPIN].hp, TAILS[STING.LEAP].hp)).toBeLessThan(HP_MAX);
  });

  it('burns who strikes it with a blade or a fist with its acid, not another xenomorph', () => {
    const { inner, ps } = room(ROLE.MARINE, ROLE.XENO, ROLE.XENO);
    const [m, x] = ps;
    face(m.state, x.state);
    m.state.cut = BLOW.HOOK;
    inner.punch(m);
    expect(m.state.hp).toBe(HP_MAX - 1);
    expect(x.state.hp).toBe(XENO_HP - 1);
    // The katana too.
    face(m.state, x.state);
    Object.assign(m.state, { blade: true, wield: true, cut: 0, swing: 1 });
    inner.cut(m);
    expect(m.state.hp).toBe(HP_MAX - 2);
    expect(x.state.hp).toBeLessThan(XENO_HP - 1);
  });

  it('pins an enemy its dash reaches: health, a long stumble, his flag dropped; then its burst is over', () => {
    const { inner, ps } = room(ROLE.XENO, ROLE.MARINE);
    const [x, m] = ps;
    face(x.state, m.state);
    Object.assign(x.state, { dash: DASH_COOLDOWN, vx: 0, vz: -12 });
    inner.tackle(x);
    expect(m.state.hp).toBe(HP_MAX - POUNCE_HP);
    expect(m.state.stun).toBe(POUNCE_STUN);
    expect(pouncing(x.state)).toBe(false);
    expect(x.state.dash).toBe(DASH_COOLDOWN - DASH_TICKS);
    // Once: the burst is spent, and the next dash of a chain pins only TACKLE_COOLDOWN later.
    inner.tackle(x);
    x.state.dash = DASH_COOLDOWN;
    inner.tackle(x);
    expect(m.state.hp).toBe(HP_MAX - POUNCE_HP);
    x.tackled -= TACKLE_COOLDOWN;
    inner.tackle(x);
    expect(m.state.hp).toBe(HP_MAX - 2 * POUNCE_HP);
  });

  it('glory kills on E a foe it faces, close, at any health: both held GLORY_TICKS, then his head eaten, a health back', () => {
    const { inner, ps, sent } = room(ROLE.XENO, ROLE.MARINE);
    const [x, m] = ps;
    face(x.state, m.state);
    let seq = 0;
    const go = (p: Pl, keys: number, yaw: number) => {
      p.bank = 99;
      inner.apply(p, { seq: ++seq & 65535, keys, yaw, pitch: 0 });
    };
    const e = (yaw: number) => {
      go(x, KEY.USE, yaw);
      const held = x.state.lock ?? 0;
      go(x, 0, yaw);
      return held;
    };
    // At full health and armour (the user, 2026-11-16: whenever it wants), but out of its look,
    // then too far: six metres off is no longer close (the user, 2026-11-17).
    Object.assign(m.state, { hp: HP_MAX, armor: ARMOR_MAX });
    x.state.hp = XENO_HP - 2;
    expect(e(Math.PI)).toBe(0);
    m.state.z = 45;
    expect(e(0)).toBe(0);
    m.state.z = 51 - GLORY_REACH - 0.3;
    expect(e(0)).toBe(0);
    // Two metres off, ahead: held, and it dashes to a metre of him over the lock's first
    // GLORY_DASH ticks, then stays.
    m.state.z = 49;
    go(x, KEY.USE, 0);
    expect([x.state.lock, x.state.foe, m.state.lock, m.state.foe]).toEqual([
      GLORY_TICKS,
      m.info.id,
      GLORY_TICKS,
      x.info.id,
    ]);
    for (let k = 0; k < GLORY_DASH; k++) {
      go(x, 0, 0);
    }
    expect(x.state.z).toBeCloseTo(50, 3);
    expect([x.state.vx, x.state.vz]).toEqual([0, 0]);
    go(x, 0, 0);
    expect(x.state.z).toBeCloseTo(50, 3);
    const [mx, mz] = [m.state.x, m.state.z];
    for (let k = 0; k < GLORY_TICKS - 3 - GLORY_DASH; k++) {
      go(x, KEY.FORWARD | KEY.SPRINT, 0);
      go(m, KEY.BACK | KEY.SPRINT, Math.PI);
    }
    // Neither moves, and he cannot get away.
    expect([m.state.x, m.state.z, m.state.down]).toEqual([mx, mz, 0]);
    expect(m.state.lock).toBeGreaterThan(0);
    for (let k = 0; k < 2; k++) {
      go(x, 0, 0);
    }
    expect(m.state.down).toBeGreaterThan(0);
    expect([m.state.lost, x.state.lock, m.state.lock]).toEqual([LIMB.EATEN, 0, 0]);
    const frag = sent.map(s => JSON.parse(s)).find(s => s.t == 'frag');
    expect(frag).toMatchObject({ by: x.info.id, who: m.info.id, how: FRAG.GLORY });
    // Eating him gave it XENO_FEED health back (the user, 2026-11-17), never past XENO_HP.
    expect(x.state.hp).toBe(XENO_HP - 2 + XENO_FEED);
  });

  it('gets no more than XENO_HP from a foe it eats', () => {
    const { inner, ps } = room(ROLE.XENO, ROLE.MARINE);
    const [x, m] = ps;
    face(x.state, m.state);
    x.bank = m.bank = 999;
    inner.apply(x, { seq: 1, keys: KEY.USE, yaw: 0, pitch: 0 });
    for (let k = 2; k < GLORY_TICKS + 4; k++) {
      inner.apply(x, { seq: k, keys: 0, yaw: 0, pitch: 0 });
    }
    expect(m.state.lost).toBe(LIMB.EATEN);
    expect(x.state.hp).toBe(XENO_HP);
  });

  it('dashes to its prey the same from a snapshot: the predictor replays it to the bit', () => {
    const s = {
      ...at(-20, 0, { z: 50, yaw: 0, lock: GLORY_TICKS - 5, foe: 1, vx: 0.5, vz: -19.25 }),
      ack: 0,
      by: 0,
    };
    const q = {
      ...s,
      ...decodeSnapshot(encodeSnapshot({ tick: 1, players: [s], ...IDLE }))!.players[0],
    };
    for (let k = 0; k < GLORY_DASH; k++) {
      for (const p of [s, q]) {
        step(p, { seq: k, keys: KEY.FORWARD, yaw: 0, pitch: 0 }, pit, 0, true, [], XENO);
      }
      expect([q.x, q.y, q.z, q.vx, q.vz]).toEqual([s.x, s.y, s.z, s.vx, s.vz]);
    }
    // It went on along its speed, keys or not, then stopped.
    expect(s.z).toBeCloseTo(50 - (19.25 * (GLORY_DASH - 5)) / 60, 3);
    expect([s.vx, s.vz]).toEqual([0, 0]);
  });

  it('glory kills only close, and only what it sees: no prey behind a wall', () => {
    // A thin wall at x = 1: a foe past it is hidden, one as close in the open is not.
    const [floor] = pit.def.brushes;
    const walled = build({ ...pit.def, brushes: [floor, box([1, 0, -10], [1.3, 5, 10])] });
    const open = build({ ...pit.def, brushes: [floor] });
    const me = at(0, 0, { yaw: EAST });
    const foe = (x: number) => ({ ...at(x, 0), id: 7, hp: HP_MAX });
    expect(glory(me, [foe(2.2)], walled)).toBeUndefined();
    expect(glory(me, [foe(2.2)], open)?.id).toBe(7);
    // Only very close (the user, 2026-11-17): GLORY_REACH, as the katana.
    const q = at(-3, 0, { yaw: WEST });
    expect(glory(q, [foe(-3 - GLORY_REACH + 0.2)], pit)?.id).toBe(7);
    expect(glory(q, [foe(-3 - GLORY_REACH - 0.2)], pit)).toBeUndefined();
    expect(glory(q, [foe(-9)], pit)).toBeUndefined();
    // The katana's: close, and weak.
    expect(glory(q, [foe(-4)])).toBeUndefined();
    expect(glory(q, [{ ...foe(-4), hp: GLORY_HP }])?.id).toBe(7);
  });
});
