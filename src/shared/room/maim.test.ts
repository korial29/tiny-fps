// The assault rifle bursts an arm off a xeno that lives on (the user, 2026-12-29): looks only, one a life.
import { describe, expect, it } from 'vitest';
import { match } from '../../../test/weapon';
import { ARM_BURST, XENO_HP } from '../constants/health';
import { RIFLE_HITS } from '../constants/guns';
import { FLAK_SHARD } from '../flak/constants';
import { step } from '../gun';
import { KITS, ROLE } from '../kit';
import { ROOFTOPS } from '../map';
import { SHURIKEN } from '../ninja/constants';
import { spawn } from '../physics';
import { launch } from '../plasma';
import { decodeSnapshot } from '../protocol/decode';
import { onWire } from '../protocol/input';
import { KIND } from '../survival/crawler/data';
import { KEY, LIMB } from '../types';
import type { PlayerInfo } from '../types';
import { build } from '../world';

/** The slab is at y 1: the chest, and the head. */
const [CHEST, HEAD] = [2.1, 2.7];
const { NONE, ARM_L, ARM_R } = LIMB;

/** Bob, a xeno 10 m east of Cy, who fires at him; `as` what else he is. */
const facing = (as: Partial<PlayerInfo> = {}, rules = {}) => {
  const m = match(rules);
  const bob = m.room['peers'].get(m.bob)!;
  const cy = m.room['peers'].get(m.cy)!;
  Object.assign(bob.info, { role: ROLE.XENO, ...as });
  m.put(m.cy, 0, 0, { clip: 1 });
  m.put(m.bob, 10, 0, { armor: 0, hp: XENO_HP });
  let id = 0;
  /** A round of `power` at the height `y`: what is off him then. */
  const shoot = (power = 0, y = CHEST, z = 0.1) => {
    m.room['fly']({ ...launch(m.state(m.cy), 0), id: id++ & 255, power, y, z, left: 30 }, 30);
    return bob.state.lost;
  };
  /** Rounds at the chest until an arm goes: how many wounds it took. */
  const burst = () => {
    let n = 0;
    while (!bob.state.lost && n < 200) {
      bob.state.hp = XENO_HP;
      bob.graze = RIFLE_HITS - 1;
      n++;
      shoot();
    }
    return n;
  };
  return { m, bob, cy, shoot, burst };
};

describe('an arm a rifle round bursts off a living xeno', () => {
  it('goes on some wounds, about ARM_BURST of them, on the side hit', () => {
    let wounds = 0;
    const seen = new Set<number>();
    const { m, bob, shoot } = facing();
    for (let k = 0; k < 1200; k++) {
      Object.assign(bob.state, { hp: XENO_HP, lost: NONE });
      bob.graze = RIFLE_HITS - 1;
      m.room['ticks']++;
      if (shoot(0, CHEST, k % 2 ? 0.1 : -0.1)) {
        // He faces east: his right is south, +z.
        expect(bob.state.lost).toBe(k % 2 ? ARM_R : ARM_L);
        wounds++;
        seen.add(bob.state.lost!);
      }
      expect(bob.state).toMatchObject({ hp: XENO_HP - 1, down: 0 });
    }
    expect(seen).toEqual(new Set([ARM_L, ARM_R]));
    expect(Math.abs(wounds / 1200 - ARM_BURST)).toBeLessThan(0.05);
  });

  it('never goes by a graze, nor by a round that hits the head or a leg', () => {
    const { bob, shoot } = facing();
    for (let k = 0; k < 200; k++) {
      Object.assign(bob.state, { hp: XENO_HP });
      bob.graze = 0;
      expect(shoot()).toBe(NONE);
      expect(bob.state.hp).toBe(XENO_HP);
      bob.graze = RIFLE_HITS - 1;
      expect(shoot(0, k % 2 ? HEAD : 1.4)).toBe(NONE);
    }
  });

  it('never goes by a round his armour stops', () => {
    const { bob, shoot } = facing();
    for (let k = 0; k < 200; k++) {
      Object.assign(bob.state, { hp: XENO_HP, armor: 5 });
      bob.graze = RIFLE_HITS - 1;
      expect(shoot()).toBe(NONE);
    }
  });

  it.each([
    ['the pistol', 1, {}],
    ['a flak shard', FLAK_SHARD, {}],
    ['a shuriken', SHURIKEN, {}],
    // Its rounds fly as the rifle's (power 0).
    ['the Hunter’s wrist laser', 0, { role: ROLE.HUNTER }],
  ])('never goes by %s', (_, power, as) => {
    const { bob, cy, shoot } = facing();
    Object.assign(cy.info, as);
    for (let k = 0; k < 200; k++) {
      Object.assign(bob.state, { hp: XENO_HP, down: 0 });
      bob.graze = RIFLE_HITS - 1;
      expect(shoot(power)).toBe(NONE);
    }
  });

  it.each([
    ['a man', { role: ROLE.MARINE }, {}],
    ['a crawler', { kind: KIND.CRAWLER }, { mode: 'survival', bots: 4 }],
    ['a zombie', { kind: KIND.ZOMBIE }, { mode: 'survival', bots: 4 }],
  ])('never leaves %s without one', (_, as, rules) => {
    const { m, bob, shoot } = facing(as, rules);
    for (let k = 0; k < 200; k++) {
      Object.assign(bob.state, { hp: XENO_HP, down: 0 });
      bob.graze = RIFLE_HITS - 1;
      m.room['ticks']++;
      shoot(0, 1.2);
      shoot(0, CHEST);
      if (!bob.state.down) {
        expect(bob.state.lost ?? 0).toBe(NONE);
      }
    }
  });

  it('is one a life: the other arm stays, the killing round takes its own limb, and it comes back whole', () => {
    const { m, bob, shoot, burst } = facing();
    expect(burst()).toBeLessThan(200);
    expect(bob.state.lost).toBe(ARM_R);
    for (let k = 0; k < 100; k++) {
      Object.assign(bob.state, { hp: XENO_HP });
      bob.graze = RIFLE_HITS - 1;
      expect(shoot(0, CHEST, -0.1)).toBe(ARM_R);
    }
    // On the wire while it lives.
    m.ticks(4);
    const sent = decodeSnapshot(m.bob.bins.at(-1)!)!.players.find(p => p.id === bob.info.id)!;
    expect([sent.lost, sent.down]).toEqual([ARM_R, 0]);
    Object.assign(bob.state, { hp: 1 });
    m.put(m.cy, 0, 0, { clip: 1 });
    Object.assign(bob.state, { x: 10, y: 1, z: 0 });
    bob.graze = RIFLE_HITS - 1;
    expect(shoot(0, HEAD, 0)).toBe(LIMB.HEAD);
    expect(bob.state.down).toBeGreaterThan(0);
    for (let k = 0; k < 2000 && bob.state.down; k++) {
      m.hold(m.bob, 1, 0);
    }
    expect(bob.state).toMatchObject({ down: 0, lost: NONE });
  });

  it('changes no rule: the same inputs move and strike to the same floats with it and without', () => {
    const world = build(ROOFTOPS);
    const kit = KITS[ROLE.XENO];
    const [whole, maimed] = [0, 1].map(() => spawn(0, world, 0, 0, kit));
    maimed.lost = ARM_L;
    let s = 77;
    const rnd = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648;
    let swings = 0;
    for (let k = 0; k < 1500; k++) {
      const keys =
        (rnd() < 0.8 ? KEY.FORWARD : 0) |
        (rnd() < 0.5 ? KEY.SPRINT : 0) |
        (rnd() < 0.4 ? KEY.FIRE : 0) |
        (rnd() < 0.1 ? KEY.JUMP : 0) |
        (rnd() < 0.1 ? KEY.DASH : 0);
      const i = onWire({ seq: k, keys, yaw: (k / 200) % 6, pitch: 0 });
      const [a, b] = [whole, maimed].map(p => step(p, i, world, 0, true, [], kit));
      expect(b).toBe(a);
      expect({ ...maimed, lost: whole.lost }).toEqual(whole);
      swings += +!!whole.swing;
      // A fall off the roofs is a death, which clears it (sink()).
      maimed.lost = ARM_L;
    }
    expect(swings).toBeGreaterThan(100);
  });
});
