import { describe, expect, it } from 'vitest';
import { CUTS } from '../constants/blade';
import {
  GLORY_DASH,
  ACID_HP,
  EXEC,
  GLORY_HP,
  GLORY_TICKS,
  POUNCE_HP,
  POUNCE_STUN,
  XENO_HP,
} from '../constants/health';
import { DASH_COOLDOWN } from '../constants/movement';
import { KITS, ROLE } from '../kit';
import { ROOFTOPS } from '../map';
import { FRAG } from '../protocol/text';
import { Room } from '../room';
import { CUT, KEY, LIMB, MODE } from '../types';
import type { Conn, Input, PlayerState } from '../types';

describe('the xeno in a room', () => {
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

  it.each([
    ['running away', ROLE.MARINE, [0.3, -1.4], EXEC.FIST],
    ['running across', ROLE.MARINE, [1.3, 0], EXEC.FIST],
    ['running at him', ROLE.MARINE, [0, 1.2], EXEC.FIST],
    ['running across', ROLE.XENO, [1.3, 0], 1],
  ])(
    'dashes to where a foe %s stands, not to where he drew him (class %i)',
    (_, role, by, near) => {
      const { inner, ps } = room(role, ROLE.MARINE);
      const [k, m] = ps;
      face(k.state, m.state);
      m.state.z = 49;
      m.state.hp = GLORY_HP;
      k.bank = m.bank = 999;
      // Drawn late, as a client has him: he has run on since.
      const drew = { ...m.state };
      Object.assign(inner, { enemies: () => [drew] });
      m.state.x += by[0];
      m.state.z += by[1];
      let seq = 0;
      const step = (p: typeof k, keys: number) =>
        inner.apply(p, { seq: ++seq, keys, yaw: p.state.yaw, pitch: 0 });
      step(k, KEY.USE);
      expect(k.state.lock).toBeGreaterThan(0);
      for (let t = 0; t < GLORY_DASH; t++) {
        step(m, KEY.FORWARD | KEY.SPRINT);
        step(k, KEY.FORWARD | KEY.SPRINT);
      }
      expect(Math.hypot(k.state.x - m.state.x, k.state.z - m.state.z)).toBeCloseTo(near, 1);
    },
  );

  it('executes on E a weak foe ahead with the katana in hand: a dash, a thrust, a cut down that takes his head', () => {
    const { inner, ps, sent } = room(ROLE.MARINE, ROLE.MARINE);
    const [k, m] = ps;
    face(k.state, m.state);
    // Two metres off: the swordsman dashes in to EXEC.REACH.
    m.state.z = 49;
    k.bank = m.bank = 999;
    let seq = 0;
    const step = (p: typeof k, keys: number) =>
      inner.apply(p, { seq: ++seq, keys, yaw: p.state.yaw, pitch: 0 });
    const e = () => {
      step(k, KEY.USE | KEY.BLADE);
      step(k, KEY.BLADE);
    };
    Object.assign(k.state, { blade: true });
    // Too strong: nothing.
    m.state.hp = GLORY_HP + 1;
    e();
    expect(m.state.lock ?? 0).toBe(0);
    m.state.hp = GLORY_HP;
    step(k, KEY.USE | KEY.BLADE);
    expect([k.state.lock, m.state.lock]).toEqual([EXEC.TICKS, EXEC.TICKS]);
    expect([k.state.exec, m.state.exec]).toEqual([EXEC.KILLER, EXEC.VICTIM]);
    expect([k.state.foe, m.state.foe]).toEqual([m.info.id, k.info.id]);
    const cuts: [number, number, number][] = [];
    let swung = 0;
    for (let t = 1; t < EXEC.TICKS; t++) {
      // He runs, it shoots: neither counts.
      step(m, KEY.BACK | KEY.SPRINT | KEY.FIRE);
      step(k, KEY.FIRE | KEY.LEFT);
      // A swing that starts: its count goes up.
      if ((k.state.swing ?? 0) > swung) {
        cuts.push([t, k.state.cut!, k.state.swing!]);
      }
      swung = k.state.swing ?? 0;
      if (t == GLORY_DASH) {
        // In front of him.
        expect(Math.hypot(k.state.x - m.state.x, k.state.z - m.state.z)).toBeCloseTo(EXEC.REACH, 1);
      }
      if (t < EXEC.TICKS - 1) {
        expect([m.state.down, m.state.hp, m.state.z]).toEqual([0, GLORY_HP, 49]);
      }
    }
    expect(cuts).toEqual([
      [EXEC.CUTS[0], CUT.THRUST, CUTS[CUT.THRUST].ticks],
      [EXEC.CUTS[1], CUT.SLASH, CUTS[CUT.SLASH].ticks],
    ]);
    // The lock's last tick is the strike of the cut down: his head goes, the body falls back.
    const c = CUTS[CUT.SLASH];
    expect(c.ticks - k.state.swing!).toBe(c.strike);
    expect(m.state.down).toBeGreaterThan(0);
    expect([m.state.lost, m.state.lock ?? 0, k.state.lock ?? 0, k.state.exec]).toEqual([
      LIMB.HEAD,
      0,
      0,
      0,
    ]);
    // Not thrown: he tips over from his knee where he is (feast.ts).
    expect([m.state.vx, m.state.vz]).toEqual([0, 0]);
    const frag = sent.map(s => JSON.parse(s)).find(s => s.t == 'frag');
    expect(frag).toMatchObject({ by: k.info.id, who: m.info.id, how: FRAG.GLORY });
  });

  it('burns with its acid blood the one who executes a xeno', () => {
    const { inner, ps } = room(ROLE.MARINE, ROLE.XENO);
    const [k, m] = ps;
    face(k.state, m.state);
    m.state.z = 49;
    k.bank = m.bank = 999;
    let seq = 0;
    const step = (p: typeof k, keys: number) =>
      inner.apply(p, { seq: ++seq, keys, yaw: p.state.yaw, pitch: 0 });
    m.state.hp = GLORY_HP;
    const life = k.state.hp + (k.state.armor ?? 0);
    step(k, KEY.USE);
    expect(m.state.exec).toBe(EXEC.VICTIM);
    for (let t = 1; t < EXEC.TICKS && k.state.lock; t++) {
      step(m, 0);
      if (k.state.lock) {
        step(k, 0);
      }
    }
    expect([m.state.down > 0, m.state.lost]).toEqual([true, LIMB.BURST]);
    expect(k.state.hp + (k.state.armor ?? 0)).toBe(life - ACID_HP);
  });

  it('executes on E a weak foe ahead with the fists, whatever else is in hand: a dash, no cut, his head burst', () => {
    const { inner, ps, sent } = room(ROLE.MARINE, ROLE.NINJA);
    const [k, m] = ps;
    face(k.state, m.state);
    m.state.z = 49;
    k.bank = m.bank = 999;
    // The gun in hand, and a katana he does not hold: the fists all the same.
    Object.assign(k.state, { ammo: 20, mag: 10, blade: true });
    let seq = 0;
    const step = (p: typeof k, keys: number) =>
      inner.apply(p, { seq: ++seq, keys, yaw: p.state.yaw, pitch: 0 });
    // Too strong: nothing.
    m.state.hp = GLORY_HP + 1;
    step(k, KEY.USE);
    step(k, 0);
    expect(m.state.lock ?? 0).toBe(0);
    m.state.hp = GLORY_HP;
    step(k, KEY.USE);
    expect([k.state.lock, m.state.lock, k.state.wield]).toEqual([EXEC.TICKS, EXEC.TICKS, false]);
    expect([k.state.exec, m.state.exec]).toEqual([EXEC.KILLER, EXEC.VICTIM]);
    for (let t = 1; t < EXEC.TICKS; t++) {
      step(m, KEY.BACK | KEY.SPRINT | KEY.FIRE);
      if (!k.state.lock) {
        // His victim's last tick ended it.
        break;
      }
      step(k, KEY.FIRE | KEY.BLADE);
      // No swing, no shot, no katana coming to hand.
      expect([k.state.swing, k.state.wield, k.state.shots]).toEqual([0, false, 0]);
      if (t == GLORY_DASH) {
        // Closer than the swordsman: a fist's reach.
        expect(Math.hypot(k.state.x - m.state.x, k.state.z - m.state.z)).toBeCloseTo(EXEC.FIST, 1);
      }
      if (t < EXEC.TICKS - 1) {
        expect([m.state.down, m.state.hp, m.state.z]).toEqual([0, GLORY_HP, 49]);
      }
    }
    expect(m.state.down).toBeGreaterThan(0);
    expect([m.state.lost, m.state.lock ?? 0, k.state.lock ?? 0]).toEqual([LIMB.BURST, 0, 0]);
    expect([m.state.vx, m.state.vz]).toEqual([0, 0]);
    const frag = sent.map(s => JSON.parse(s)).find(s => s.t == 'frag');
    expect(frag).toMatchObject({ by: k.info.id, who: m.info.id, how: FRAG.GLORY });
  });

  it('spaces an execution by the bodies’ girth, stepping back when E is pressed closer (the user, 2026-11-24)', () => {
    const { inner, ps } = room(ROLE.MARINE, ROLE.HUNTER);
    const [k, m] = ps;
    face(k.state, m.state);
    // Point-blank: the two would stand in each other.
    k.state.z = 50.4;
    m.state.hp = GLORY_HP;
    k.bank = m.bank = 999;
    let seq = 0;
    const step = (p: typeof k, keys: number) =>
      inner.apply(p, { seq: ++seq, keys, yaw: p.state.yaw, pitch: 0 });
    step(k, KEY.USE);
    expect(k.state.exec).toBe(EXEC.KILLER);
    for (let t = 1; t <= GLORY_DASH; t++) {
      step(m, 0);
      step(k, 0);
    }
    // The Hunter's bulk on top of a fist's reach, and further than before.
    const d = Math.hypot(k.state.x - m.state.x, k.state.z - m.state.z);
    expect(d).toBeCloseTo(EXEC.FIST + KITS[ROLE.HUNTER].girth!, 1);
    expect(d).toBeGreaterThan(0.4);
  });

  it('ends an execution with neither hurt when the swordsman goes down in it', () => {
    const { inner, ps } = room(ROLE.MARINE, ROLE.MARINE);
    const [k, m] = ps;
    face(k.state, m.state);
    Object.assign(k.state, { blade: true, wield: true });
    m.state.hp = GLORY_HP;
    k.bank = m.bank = 99;
    inner.apply(k, { seq: 1, keys: KEY.USE | KEY.BLADE, yaw: 0, pitch: 0 });
    expect(m.state.exec).toBe(EXEC.VICTIM);
    k.state.down = 100;
    inner.apply(m, { seq: 1, keys: 0, yaw: Math.PI, pitch: 0 });
    expect([m.state.lock, m.state.exec, m.state.down, m.state.hp]).toEqual([0, 0, 0, GLORY_HP]);
  });

  it('ends a glory kill when the xeno goes down, the prey free; a dash into a weak foe only pins', () => {
    const { inner, ps } = room(ROLE.XENO, ROLE.MARINE);
    const [x, m] = ps;
    face(x.state, m.state);
    m.state.hp = GLORY_HP;
    x.bank = m.bank = 99;
    inner.apply(x, { seq: 1, keys: KEY.USE, yaw: 0, pitch: 0 });
    expect(m.state.lock).toBe(GLORY_TICKS);
    x.state.down = 100;
    inner.apply(m, { seq: 1, keys: 0, yaw: Math.PI, pitch: 0 });
    expect([m.state.lock, m.state.down, m.state.hp]).toEqual([0, 0, GLORY_HP]);
    // The dash.
    const two = room(ROLE.XENO, ROLE.MARINE);
    const [y, n] = two.ps;
    face(y.state, n.state);
    n.state.hp = GLORY_HP;
    Object.assign(y.state, { dash: DASH_COOLDOWN, vx: 0, vz: -12 });
    two.inner.tackle(y);
    expect([n.state.hp, n.state.down, n.state.stun]).toEqual([
      GLORY_HP - POUNCE_HP,
      0,
      POUNCE_STUN,
    ]);
  });

  it('wears no armour and heals up to its own health', () => {
    const { inner, ps } = room(ROLE.XENO);
    const [x] = ps;
    const [vx, vy, vz] = ROOFTOPS.vests![0];
    Object.assign(x.state, { x: vx, y: vy, z: vz, armor: 0 });
    inner.heal(inner.players());
    expect(x.state.armor ?? 0).toBe(0);
    const [px, py, pz] = ROOFTOPS.packs![0];
    Object.assign(x.state, { x: px, y: py, z: pz, hp: XENO_HP - 1 });
    inner.heal(inner.players());
    expect(x.state.hp).toBe(XENO_HP);
  });
});
