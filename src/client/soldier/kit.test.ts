import { describe, expect, it } from 'vitest';
import { ROLE } from '../../shared/kit';
import { mask } from '../ninja/mask';
import { LEATHER, POLISHED } from '../armor/data/ninja';
import { PAD } from '../armor/regions/colours';
import { DOWN_TICKS } from '../../shared/constants/guns';
import { TICK_HZ } from '../../shared/constants/core';
import { STILL } from '../../shared/physics';
import { LIMB, MODE, NOBODY, SIDE } from '../../shared/types';
import type { PlayerState, Rover } from '../../shared/types';
import { LONG_HOLD } from '../gun/kinds';
import { foregrip } from '../gun/reload';
import { GLOSS, SHINE, STRIDE } from '../mesh';
import type { Vec3 } from '../mesh';
import { JOINT as J, solve, turn } from '../rig';
import { FRY, dissolve, fried } from './grasp';
import { HUNTER_GEAR } from './hunter';
import { animate } from './animate';
import { seatOf } from './runner';
import { soldier } from './draw';
import { stance } from './stance';
import type { Runner } from './types';
import { hunter } from '../hunter/model';
import { pack } from './pack';
import { DT, hold, man } from './kit.setup';

describe('a runner the rail gun’s bolt puts down', () => {
  it('comes apart over FRY seconds from the moment he goes down, and only when fried', () => {
    const down = (left: number, fry = true) =>
      fried({ ...STILL, fried: fry, down: left } as PlayerState);
    expect(down(DOWN_TICKS)).toBe(0);
    expect(down(DOWN_TICKS - (FRY * TICK_HZ) / 2)).toBeCloseTo(0.5, 6);
    expect(down(1)).toBe(1);
    expect(down(DOWN_TICKS / 2, false)).toBe(0);
    expect(down(0)).toBe(0);
  });

  it('glows, drifts up and thins to nothing', () => {
    const tris = 400;
    const make = () =>
      Array.from({ length: tris * 3 }, () => [0, 1, 0, 0, 1, 0, 0.5, 0.2, -1, 0.1]).flat();
    const whole = make();
    dissolve(whole, 0, 0);
    expect(whole).toEqual(make());
    const half = [1, 2, 3, ...make()];
    dissolve(half, 3, 0.5);
    // The vertices before `from` are not touched.
    expect(half.slice(0, 3)).toEqual([1, 2, 3]);
    const n = (half.length - 3) / (3 * STRIDE);
    expect(n).toBeGreaterThan(tris * 0.4);
    expect(n).toBeLessThan(tris * 0.6);
    for (let o = 3; o < half.length; o += STRIDE) {
      expect(half[o + 8]).toBe(-2);
      expect(half[o + 1]).toBeGreaterThanOrEqual(1);
    }
    const gone = make();
    dissolve(gone, 0, 1);
    expect(gone).toHaveLength(0);
  });
});

describe('a runner with the rail gun', () => {
  it('puts it away on a wall-run: it does not fire there (shared/gun/stow.ts)', () => {
    const r = hold({
      mode: MODE.WALLRUN,
      ground: false,
      y: 1.2,
      wall: SIDE.EAST,
      vz: -8,
      rail: 100,
      railed: true,
    });
    const out: number[] = [];
    soldier(out, r, [0.1, 0.8, 0.2], 3);
    expect(out.filter((v, i) => i % STRIDE == 8 && v == SHINE).length).toBe(0);
    const { s } = stance(r);
    const [at] = foregrip(s.pos[J.HAND_R], s.rot[J.HAND_R]);
    expect(Math.hypot(...s.pos[J.HAND_L].map((v, i) => v - at[i]))).toBeGreaterThan(0.1);
  });

  it('holds it in both hands, the left round the front grip, standing, running and looking up or down', () => {
    for (const [vz, pitch] of [
      [0, 0],
      [0, -0.5],
      [0, 0.5],
      [-6, 0],
      [-9, 0],
    ]) {
      const p = {
        id: 1,
        x: 0,
        y: 0,
        z: 0,
        vy: 0,
        yaw: 0,
        ground: true,
        ...STILL,
        vz,
        pitch,
        rail: 100,
        railed: true,
      } as PlayerState;
      const book = new Map<number, Runner>();
      for (let i = 0; i < 60; i++) {
        animate(book, [p], 1 / 60);
      }
      const { s } = stance(book.get(p.id)!);
      const [at] = foregrip(s.pos[J.HAND_R], s.rot[J.HAND_R]);
      const q = s.rot[J.HAND_L];
      const [fing, x] = [turn(q, [0, -1, 0]), turn(q, [1, 0, 0])];
      const palm = [0, 1, 2].map(
        i => s.pos[J.HAND_L][i] + fing[i] * LONG_HOLD[0] + x[i] * LONG_HOLD[1],
      );
      expect(Math.hypot(...palm.map((v, i) => v - at[i]))).toBeLessThan(0.01);
    }
  });

  it('wears a helmet when asked, in the team colour, on the head, and not on a head that is cut off', () => {
    const r = hold({}, 5);
    const [bare, capped] = [[], []] as number[][];
    soldier(bare, r, [0.9, 0.1, 0.1], 1);
    soldier(capped, r, [0.9, 0.1, 0.1], 1, true);
    expect(capped.length).toBeGreaterThan(bare.length);
    // Every added vertex is near a joint: the helmet, and the space suit's pack, hose and armour
    // plates.
    const { pos } = solve(r.gait.pose());
    const off = (i: number, j: number) =>
      Math.hypot(...[0, 1, 2].map(k => capped[i + k] - pos[j][k]));
    for (let i = bare.length; i < capped.length; i += STRIDE) {
      expect(Math.min(...pos.map((_, j) => off(i, j)))).toBeLessThan(0.35);
    }
    // A head the katana took off wears no helmet and no hose: the body keeps its pack and armour.
    const cut = hold({ down: 200, hp: 0, lost: LIMB.HEAD }, 30);
    expect(cut.cut?.limb).toBe(LIMB.HEAD);
    const [a, b, suit] = [[], [], []] as number[][];
    soldier(a, cut, [0.9, 0.1, 0.1], 1);
    const sk = soldier(b, cut, [0.9, 0.1, 0.1], 1, true)!;
    pack(suit, sk.pos[J.CHEST], sk.rot[J.CHEST], [0.9, 0.1, 0.1], 1);
    // The armour is cut out of the stump's skin: it comes after it, so the rest is at least as much.
    expect(b.length).toBeGreaterThanOrEqual(a.length + suit.length);
  });
});

describe('the ninja', () => {
  it('wears his own armour on an armoured map, over the black suit, and the face guard', () => {
    const team = [0.15, 0.4, 1];
    const [marine, ninja, bare] = [[], [], []] as number[][];
    soldier(marine, hold({}, 5), team, 3, false, true);
    const r = hold({}, 5);
    r.look = { role: ROLE.NINJA };
    soldier(ninja, r, team, 3, false, true);
    soldier(bare, hold({}, 5), team, 3);
    const guard: number[] = [];
    mask(guard, [0, 0, 0], [0, 0, 0, 1]);
    // Fewer plates than the marine, but some: his straps, his bracers, his shin guards and his shoulder pads, in the team's colour.
    // (His own pads, forearm guards and gloves outweigh the marine's whole body close by: count the plates' gloss.)
    expect(ninja.length).toBeGreaterThan(bare.length + guard.length);
    const gloss = (v: number[]) => v.filter((x, i) => i % STRIDE == 8 && x == GLOSS).length;
    expect(gloss(marine)).toBeGreaterThan(gloss(ninja));
    // Heights from his feet.
    // In `c`: the team's colour, his in near black (PAD; the user, 2026-11-28).
    const plated = (v: number[], lo: number, hi: number, c = v == ninja ? PAD : team) => {
      let [n, feet] = [0, Infinity];
      for (let i = 0; i < v.length; i += STRIDE) {
        feet = Math.min(feet, v[i + 1]);
      }
      for (let i = 0; i < v.length; i += STRIDE) {
        const y = v[i + 1] - feet;
        // Glossy: a plate, not the suit's stripes.
        n += +(y > lo && y < hi && v[i + 8] == GLOSS && v[i + 6] == c[0]);
      }
      return n;
    };
    // None of his armour in the team's colour (the user, 2026-11-28).
    expect(plated(ninja, 0, 2, team)).toBe(0);
    // Light steel on his shins and knees (the user, 2026-12-25), under the knee pads.
    expect(ninja.some((x, i) => i % STRIDE == 6 && Math.abs(x - POLISHED[0]) < 1e-6)).toBe(true);
    expect(plated(ninja, 0.2, 0.3)).toBe(0);
    expect(plated(marine, 0.2, 0.3)).toBe(0);
    // The leather straps over his chest (the user, 2026-12-25), in place of a breastplate.
    expect(ninja.some((x, i) => i % STRIDE == 6 && Math.abs(x - LEATHER[0]) < 1e-6)).toBe(true);
    // No plate on his thighs (his bracers hang lower than their tops), and none of the marine's belly plates' gloss on his back's sides.
    expect(plated(ninja, 0.6, 0.8)).toBe(0);
    expect(plated(marine, 0.6, 0.8)).toBeGreaterThan(0);
    // Slate or black where the other wears his team's colour: far more of him is dark.
    const dark = (v: number[]) => {
      let n = 0;
      for (let i = 0; i < v.length; i += STRIDE) {
        n += +(v[i + 6] < 0.18 && v[i + 7] < 0.18 && v[i + 9] < 0.18);
      }
      return n / (v.length / STRIDE);
    };
    expect(dark(ninja)).toBeGreaterThan(0.35);
    expect(dark(ninja)).toBeGreaterThan(dark(bare) * 2);
  });

  it('is cheap far away: his guard and pads coarse, under 12 000 vertices (the user, 2026-11-14: lags)', () => {
    const team = [0.15, 0.4, 1];
    const r = hold({}, 5);
    r.look = { role: ROLE.NINJA };
    const [far, near] = [[], []] as number[][];
    soldier(far, r, team, 0, false, true);
    soldier(near, r, team, 1, false, true);
    // Each piece of a runner costs its vertices every frame, at every level: 23 000 before.
    expect(far.length / STRIDE).toBeLessThan(12000);
    expect(far.length * 2).toBeLessThan(near.length);
  });

  it('draws the xeno far away under 11 000 vertices and a quarter of its near ones (the user, 2026-11-16: lags)', () => {
    const r = hold({}, 5);
    r.look = { role: ROLE.XENO };
    const [far, near] = [[], []] as number[][];
    soldier(far, r, [1, 0.2, 0.2], 0, true, false);
    soldier(near, r, [1, 0.2, 0.2], 1, true, false);
    // 23 000 before: 13 rows of ribs, every toe's knuckle and pad, the pipes up its neck.
    expect(far.length / STRIDE).toBeLessThan(11000);
    expect(far.length * 4).toBeLessThan(near.length);
  });
});

describe('the Hunter', () => {
  it('draws the complete Hunter model at the player’s feet instead of the Marine skin', () => {
    // All he finds on the racks carried, so that every part is drawn.
    const r = hold(HUNTER_GEAR, 5);
    r.look = { role: ROLE.HUNTER };
    const out: number[] = [];
    soldier(out, r, [0.15, 0.4, 1], 0);
    const expected = Object.entries(hunter(0))
      .filter(([name]) => !name.startsWith('Dreads') && name !== 'Visor grille')
      .reduce((n, [, part]) => n + part.length, 0);
    const heights = Array.from({ length: out.length / STRIDE }, (_, i) => out[i * STRIDE + 1]);
    expect(out.length).toBeGreaterThanOrEqual(expected);
    expect(Math.min(...heights)).toBeCloseTo(r.p.y, 2);
    // Taller than the marine, though his ready stance bends him below his 2.255 m crown at rest.
    const crown = Math.max(...heights) - r.p.y;
    expect(crown).toBeGreaterThan(stance(r).s.pos[J.HEAD][1] - r.p.y + 0.3);
    expect(crown).toBeLessThan(2.255);
  });

  it('carries no weapon he has not found: harpoon, shoulder cannon and disc appear as he finds them (the user, 2026-11-26)', () => {
    const drawn = (o: Partial<PlayerState>) => {
      const r = hold({ ammo: -1, rail: -1, rifle: -1, ...o }, 5);
      r.look = { role: ROLE.HUNTER };
      const out: number[] = [];
      soldier(out, r, [0.15, 0.4, 1], 0);
      return out.length;
    };
    const part = (name: string) => hunter(0)[name].length;
    const bare = drawn({});
    expect(drawn({ ammo: 12, fists: true }) - bare).toBe(part('Harpoon'));
    expect(drawn({ rail: 0 }) - bare).toBe(part('Shoulder laser'));
    expect(drawn({ rifle: 0 }) - bare).toBe(part('Flying disc'));
    expect(drawn(HUNTER_GEAR) - bare).toBe(
      part('Harpoon') + part('Shoulder laser') + part('Flying disc'),
    );
  });

  it('runs on the marine’s animated legs instead of sliding frozen (the user, 2026-11-23)', () => {
    const feet = (n: number) => {
      const r = hold({ vz: -6 }, n);
      r.look = { role: ROLE.HUNTER };
      const out: number[] = [];
      soldier(out, r, [0.15, 0.4, 1], 0);
      // The lowest point under each half of the body, ahead of or behind the runner.
      const low = [Infinity, Infinity];
      const fore = [0, 0];
      for (let i = 0; i < out.length; i += STRIDE) {
        const side = +(out[i] > r.p.x);
        if (out[i + 1] < low[side]) {
          low[side] = out[i + 1];
          fore[side] = r.p.z - out[i + 2];
        }
      }
      return { low, fore, rig: stance(r).s.pos };
    };
    const [a, b] = [feet(40), feet(52)];
    // The stride swaps which foot leads, as the marine's does.
    expect(Math.sign(a.fore[0] - a.fore[1])).not.toBe(Math.sign(b.fore[0] - b.fore[1]));
    expect(Math.abs(a.fore[0] - b.fore[0])).toBeGreaterThan(0.2);
    // Neither boot goes through the roof.
    expect(Math.min(...a.low, ...b.low)).toBeGreaterThan(1 - 0.01);
  });
});

describe('armour without a helmet (Highline)', () => {
  it('wears plates in the team colour, no helmet, no pack, and no white', () => {
    const r = hold({}, 5);
    const team = [0.15, 0.4, 1];
    const [bare, armored, space] = [[], [], []] as number[][];
    soldier(bare, r, team, 3);
    soldier(armored, r, team, 3, false, true);
    soldier(space, r, team, 3, true);
    expect(armored.length).toBeGreaterThan(bare.length);
    // No helmet: nothing added over the head's top.
    const head = solve(r.gait.pose()).pos[J.HEAD];
    const top = (v: number[]) => {
      let m = -Infinity;
      for (let i = 0; i < v.length; i += STRIDE) {
        m = Math.max(m, v[i + 1]);
      }
      return m;
    };
    expect(top(armored)).toBeLessThan(head[1] + 0.25);
    expect(top(space)).toBeGreaterThan(top(armored));
    // The glossy plates in the team colour; the space suit's white.
    const glossy = (v: number[]) => {
      const c: number[][] = [];
      for (let i = 0; i < v.length; i += STRIDE) {
        if (v[i + 8] == GLOSS) {
          c.push([v[i + 6], v[i + 7], v[i + 9]]);
        }
      }
      return c;
    };
    expect(glossy(armored).some(([r0, g, b]) => b > r0 * 2 && b > g)).toBe(true);
    expect(glossy(armored).some(([r0, g, b]) => r0 > 0.8 && g > 0.8 && b > 0.8)).toBe(false);
    expect(glossy(space).some(([r0, g, b]) => r0 > 0.8 && g > 0.8 && b > 0.8)).toBe(true);
  });
});

describe('riding a rover', () => {
  const rover = (o: Partial<Rover> = {}): Rover => ({
    x: 5,
    y: 1.35,
    z: -3,
    vx: 0,
    vy: 0,
    vz: 0,
    yaw: 0.5,
    pitch: 0.1,
    roll: -0.2,
    wy: 0,
    wp: 0,
    wr: 0,
    steer: 0.3,
    driver: NOBODY,
    rider: NOBODY,
    ...o,
  });
  const dist = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const rides = (o: Partial<PlayerState> = {}) => man({ mode: MODE.RIDE, ground: false, ...o });

  it('finds the seat of who rides by the ids of the rovers: the driver, the rider, nobody on foot or unknown', () => {
    const rs = [
      rover({ driver: 4, rider: 9 }),
      rover({ yaw: -1, steer: -0.1, driver: 1, rider: 2 }),
    ];
    expect(seatOf(rides({ id: 1 }), rs)).toEqual({
      yaw: -1,
      pitch: 0.1,
      roll: -0.2,
      steer: -0.1,
      s: 0,
    });
    expect(seatOf(rides({ id: 2 }), rs)).toEqual({
      yaw: -1,
      pitch: 0.1,
      roll: -0.2,
      steer: -0.1,
      s: 1,
    });
    expect(seatOf(rides({ id: 9 }), rs)).toEqual({
      yaw: 0.5,
      pitch: 0.1,
      roll: -0.2,
      steer: 0.3,
      s: 1,
    });
    expect(seatOf(rides({ id: 3 }), rs)).toBeUndefined();
    expect(seatOf(rides({ id: 1 }))).toBeUndefined();
    expect(seatOf(man({ id: 1 }), rs)).toBeUndefined();
  });

  it('seats a runner in his rover from the first frame, where his state is, facing the nose', () => {
    const book = new Map<number, Runner>();
    const p = rides({ yaw: 2 });
    animate(book, [p], DT, undefined, undefined, [rover({ rider: 1 })]);
    const r = book.get(1)!;
    expect(r.seat?.s).toBe(1);
    const { s, yaw } = stance(r);
    expect(yaw).toBeCloseTo(0.5, 6);
    // Seated: the head a metre over the seat point, not 1.7 m.
    expect(s.pos[J.HEAD][1] - p.y).toBeLessThan(1.05);
    expect(s.pos[J.HEAD][1] - p.y).toBeGreaterThan(0.7);
    expect(Math.hypot(s.pos[J.PELVIS][0] - p.x, s.pos[J.PELVIS][2] - p.z)).toBeLessThan(0.3);
    // Out of it, he is on his feet again.
    for (let i = 0; i < 60; i++) {
      animate(book, [man()], DT, undefined, undefined, [rover()]);
    }
    expect(book.get(1)!.seat).toBeUndefined();
    expect(stance(book.get(1)!).s.pos[J.HEAD][1] - 1).toBeGreaterThan(1.45);
  });

  it('keeps both hands of the driver on the yoke and his weapons away, while a rider holds his', () => {
    const draw = (o: Partial<PlayerState>, seat: Partial<Rover>) => {
      const book = new Map<number, Runner>();
      animate(book, [rides(o)], DT, undefined, undefined, [rover(seat)]);
      const out: number[] = [];
      const s = soldier(out, book.get(1)!, [0.1, 0.8, 0.2])!;
      return { n: out.length / STRIDE, s };
    };
    for (const o of [
      { ammo: 5 },
      { railed: true, rail: 3 },
      { rifled: true },
      { blade: true, wield: true },
    ]) {
      // The sabre's bracelet stays on his arm (the user, 2026-12-31).
      const bare = draw({ blade: 'blade' in o }, { driver: 1 }).n;
      const driver = draw(o, { driver: 1 });
      expect(driver.n).toBe(bare);
      // On the grips, either side of the column.
      expect(dist(driver.s.pos[J.HAND_L], driver.s.pos[J.HAND_R])).toBeLessThan(0.45);
      expect(dist(driver.s.pos[J.HAND_L], driver.s.pos[J.HAND_R])).toBeGreaterThan(0.25);
      expect(draw(o, { rider: 1 }).n).toBeGreaterThan(bare + 50);
    }
  });

  it("holds a rider's gun out from his seated eye, not from where a standing one would be", () => {
    const book = new Map<number, Runner>();
    let p = rides({ ammo: 5, yaw: 0.5 });
    const rs = [rover({ rider: 1, pitch: 0, roll: 0 })];
    animate(book, [p], DT, undefined, undefined, rs);
    for (let i = 0; i < 20; i++) {
      p = { ...p, shots: p.shots + (i == 5 ? 1 : 0) };
      animate(book, [p], DT, undefined, undefined, rs);
    }
    const { s } = stance(book.get(1)!);
    const hand = s.pos[J.HAND_R][1] - p.y;
    expect(hand).toBeGreaterThan(0.6);
    expect(hand).toBeLessThan(1.05);
    // By the head, not over it.
    expect(hand).toBeLessThan(s.pos[J.HEAD][1] - p.y + 0.12);
  });
});
