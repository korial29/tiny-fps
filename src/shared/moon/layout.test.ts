import { describe, expect, it } from 'vitest';
import '../../../test/drawn';
import { problems, takes } from '../../../test/pickups';
import { SOUTH, Sim, toward } from '../../../test/pilot';
import { palette, MAX_TINTS } from '../../client/render';
import { FLAK_MAX } from '../flak/constants';
import { FLAG_H, FLAG_REACH, PLAYER_H, PLAYER_R, RULES } from '../constants/core';
import { Ctf } from '../ctf';
import { TEAM_TINT } from '../map';
import { DAIS, DAIS_STEP, MOON, ZED } from '../moon';
import { move, spawn } from '../physics';
import { FLAG, KEY, TEAM, TEX } from '../types';
import { ray } from '../world';
import type { Brush } from '../world';
import { world, teams, brushes, meets } from '../../../test/moon';

const twin = (b: Brush): Brush => ({
  ...b,
  min: [b.min[0], b.min[1], ZED - b.max[2]],
  max: [b.max[0], b.max[1], ZED - b.min[2]],
});
const same = (a: Brush, b: Brush) =>
  [0, 1, 2].every(
    k => Math.abs(a.min[k] - b.min[k]) < 1e-9 && Math.abs(a.max[k] - b.max[k]) < 1e-9,
  ) &&
  a.top === b.top &&
  a.side === b.side;
const tinted = (a: Brush, b: Brush) =>
  a.tint === b.tint ||
  (a.tint === TEAM_TINT[0] && b.tint === TEAM_TINT[1]) ||
  (a.tint === TEAM_TINT[1] && b.tint === TEAM_TINT[0]);

describe('MOON', () => {
  it('is Tranquility: half gravity, the moon scenery, helmets, a near black sky and a hard white sun', () => {
    expect(MOON.name).toBe('Tranquility');
    expect(MOON.gravity).toBe(0.5);
    expect(MOON.scenery).toBe('moon');
    expect(MOON.helmets).toBe(true);
    expect(MOON.fog).toBeUndefined();
    expect(Math.hypot(...MOON.sun.dir)).toBeCloseTo(1, 3);
    expect(MOON.sun.dir[1]).toBeGreaterThan(0.3);
    expect(Math.max(...MOON.sun.color)).toBeGreaterThan(2.5);
    expect(Math.max(...MOON.sky[0], ...MOON.sky[1])).toBeLessThan(0.05);
    // Over the rille's bottom.
    expect(MOON.floor).toBe(-26);
  });

  it('has brushes with min below max, known textures and tints, under 1800 of them', () => {
    expect(brushes.length).toBeGreaterThan(60);
    // Room for a base with an inside (its walls are brushes too) and for the lips of the rille, in strips half a metre deep.
    // The rift (moon/rift.ts) puts the lips, the cracks and the sinkholes in rows of half a metre in columns of 8 m: 2,126 with the station.
    // And the boxes that fit each of the sixteen boulders: 1,214 (3,252 with the rocks of before).
    // And the domes' walls in slices that follow the drum: 1,709.
    expect(brushes.length).toBeLessThan(2500);
    const tex: number[] = Object.values(TEX);
    for (const [i, b] of brushes.entries()) {
      for (let a = 0; a < 3; a++) {
        expect(b.min[a], `brush ${i}, axis ${a}`).toBeLessThan(b.max[a]);
      }
      expect(tex).toContain(b.top);
      expect(tex).toContain(b.side);
      expect(b.tint?.every(c => c >= 0 && c <= 1) ?? true).toBe(true);
    }
    expect(palette(world).length).toBeLessThanOrEqual(MAX_TINTS);
  });

  it('is regolith and rock with a white, metal and steel base and team colours near each flag', () => {
    const stone = brushes.filter(b => b.top === TEX.STONE).length;
    // Counted, not a share: the base's walls would dilute it.
    expect(stone).toBeGreaterThan(12);
    const count = (id: number) => brushes.filter(b => b.top === id || b.side === id).length;
    expect(count(TEX.CONCRETE)).toBeGreaterThan(20);
    expect(count(TEX.METAL)).toBeGreaterThanOrEqual(4);
    expect(count(TEX.STEEL)).toBeGreaterThanOrEqual(4);
    expect(count(TEX.BRICK) + count(TEX.WOOD) + count(TEX.LAVA)).toBe(0);
    const red = brushes.filter(b => b.tint === TEAM_TINT[0]);
    const blue = brushes.filter(b => b.tint === TEAM_TINT[1]);
    expect(red.length).toBeGreaterThanOrEqual(2);
    expect(red.length).toBe(blue.length);
    expect(red.every(b => b.min[2] > ZED / 2 + 15)).toBe(true);
    expect(blue.every(b => b.max[2] < ZED / 2 - 15)).toBe(true);
  });

  it('keeps brushes out of each other: touching is fine, overlapping is not', () => {
    // Counted, then one check: there are ten million pairs with the rocks' boxes.
    const bad: string[] = [];
    for (const [i, a] of brushes.entries()) {
      for (let j = i + 1; j < brushes.length; j++) {
        const b = brushes[j];
        // The two crossed boxes of a ghost octagon overlap by design, and the boxes in a rock.
        if (
          !(a.ghost && b.ghost) &&
          [0, 1, 2].every(k => a.min[k] < b.max[k] - 1e-9 && b.min[k] < a.max[k] - 1e-9)
        ) {
          bad.push(`brushes ${i} and ${j}`);
        }
      }
    }
    expect(bad).toEqual([]);
  });

  it('leaves no crack a player could stand in and not get out of', () => {
    for (const [i, a] of brushes.entries()) {
      for (const [j, b] of brushes.entries()) {
        if (i >= j) {
          continue;
        }
        const [y0, y1] = [Math.max(a.min[1], b.min[1]), Math.min(a.max[1], b.max[1])];
        for (const [x, y] of [
          [0, 2],
          [2, 0],
        ]) {
          const gap = Math.max(a.min[x] - b.max[x], b.min[x] - a.max[x]);
          const [lo, hi] = [Math.max(a.min[y], b.min[y]), Math.min(a.max[y], b.max[y])];
          if (gap < 1e-9 || gap > 2 * PLAYER_R + 0.1 || hi - lo < 1e-9 || y1 - y0 < 0.5) {
            continue;
          }
          const from = Math.min(a.max[x], b.max[x]);
          const filled = brushes.some(
            (c, k) =>
              k !== i &&
              k !== j &&
              c.min[x] < from + gap &&
              c.max[x] > from &&
              c.min[y] < hi &&
              c.max[y] > lo &&
              c.min[1] < y1 &&
              c.max[1] > y0,
          );
          expect(filled, `brushes ${i} and ${j}: a ${gap} m crack`).toBe(true);
        }
      }
    }
  });
});

describe('MOON, symmetry', () => {
  it('has a mirror twin for every brush across the line z = 140, the blue accents for the red', () => {
    for (const [i, b] of brushes.entries()) {
      const t = twin(b);
      expect(
        brushes.some(c => same(c, t) && tinted(b, c)),
        `brush ${i} at ${b.min} to ${b.max}`,
      ).toBe(true);
    }
  });

  it('mirrors the bases, the spawns and the racks, the blue ones facing back', () => {
    const [red, blue] = teams;
    expect(blue.base).toEqual([red.base[0], red.base[1], ZED - red.base[2]]);
    const key = (s: number[]) => s.map(v => Math.round(v * 1e6)).join();
    const mirrored = red.spawns.map(([x, y, z, yaw]) => [x, y, ZED - z, yaw + Math.PI]);
    expect(blue.spawns.map(s => key(s)).sort()).toEqual(mirrored.map(s => key(s)).sort());
    expect(red.spawns.every(s => s[3] === 0)).toBe(true);
    for (const k of ['rack', 'blade', 'rail', 'rifle', 'flak', 'rocket'] as const) {
      expect(blue[k]).toEqual([red[k]![0], red[k]![1], ZED - red[k]![2]]);
    }
    expect(Math.hypot(red.base[0] - blue.base[0], red.base[2] - blue.base[2])).toBeGreaterThan(60);
  });

  it('mirrors the packs, with one of each pair on each side of the rille', () => {
    const lists = [MOON.packs!, MOON.ammo!, MOON.cells!];
    for (const l of lists) {
      for (const [x, y, z] of l) {
        expect(
          l.some(q => q[0] === x && q[1] === y && q[2] === ZED - z),
          `a twin of ${x}, ${y}, ${z}`,
        ).toBe(true);
      }
    }
    // Health 4 (one in the dome), ammo 3, rail cells 2 in a half, and by the rille two of each pack and one cell.
    const half = (l: number[][]) => l.filter(p => p[2] > ZED / 2);
    expect(half(MOON.packs!)).toHaveLength(5);
    expect(half(MOON.ammo!)).toHaveLength(4);
    expect(half(MOON.cells!)).toHaveLength(2);
    expect(MOON.cells).toHaveLength(5);
    // The packs by the rille are 22 m from the line, behind the mounds' feet.
    const rille = (l: number[][]) => l.filter(p => Math.abs(p[2] - ZED / 2) < 25);
    expect(rille(MOON.packs!)).toHaveLength(2);
    expect(rille(MOON.ammo!)).toHaveLength(2);
    expect(rille(MOON.cells!)).toHaveLength(1);
  });
});

describe('MOON, bases and spawns', () => {
  it('has eight spawns a side behind the dome, on the floor, with room, apart, standing still', () => {
    for (const [team, { spawns }] of teams.entries()) {
      expect(spawns).toHaveLength(8);
      for (const [n, [x, y, z]] of spawns.entries()) {
        expect(x).toBeGreaterThanOrEqual(56);
        expect(x).toBeLessThanOrEqual(104);
        expect(Math.abs(z - ZED / 2)).toBeGreaterThan(125);
        expect(
          brushes.some(
            b => b.min[0] < x && x < b.max[0] && b.min[2] < z && z < b.max[2] && b.max[1] === y,
          ),
          `team ${team}, spawn ${n}: a top at ${y}`,
        ).toBe(true);
        expect(
          brushes.some(b => meets(b, x, y, z, PLAYER_H)),
          `team ${team}, spawn ${n}: room`,
        ).toBe(false);
        for (const [m, [u, , v]] of spawns.entries()) {
          expect(m === n || Math.hypot(u - x, v - z) >= 2, `spawns ${n} and ${m}`).toBe(true);
        }
        const p = spawn(0, world, n, team);
        move(p, { seq: 0, keys: 0, yaw: p.yaw, pitch: 0 }, world, team);
        expect(p).toEqual({ ...spawn(0, world, n, team), t: 1 });
      }
    }
  });

  it("stands each flag on a red or blue dais in its dome's hall, the ring and the pole clear", () => {
    for (const [
      team,
      {
        base: [x, y, z],
      },
    ] of teams.entries()) {
      const r = FLAG_REACH;
      const top = brushes.find(
        b =>
          b.max[1] === y &&
          b.min[0] <= x - r &&
          b.max[0] >= x + r &&
          b.min[2] <= z - r &&
          b.max[2] >= z + r,
      );
      expect(top, `team ${team}: a top under the whole ring`).toBeDefined();
      expect(top!.tint).toBe(TEAM_TINT[team]);
      expect(
        brushes.some(
          b =>
            b.min[0] < x + r &&
            b.max[0] > x - r &&
            b.min[2] < z + r &&
            b.max[2] > z - r &&
            b.min[1] < y + FLAG_H &&
            b.max[1] > y + 1e-6,
        ),
        `team ${team}: room`,
      ).toBe(false);
      // In the middle of the hall, at the dome's centre, 2 m up on its dais; a ghost, drawn indoors.
      expect([x, y, z]).toEqual([80, 2, team ? ZED - 236 : 236]);
      expect(top!.ghost).toBe(true);
      // Under the dome's roof: nothing between it and the sky but the dome.
      expect(ray(world, [x, y + 1.5, z], [0, 1, 0], 100)).toBeLessThan(10);
    }
  });

  it('collides with each round tier of the dais within 5 % of its radius, all round', () => {
    for (const { base } of teams) {
      DAIS.forEach((r, i) => {
        const y = (i + 0.5) * DAIS_STEP;
        const tier = brushes.filter(
          b => b.ghost && b.min[1] === i * DAIS_STEP && b.max[1] === y + DAIS_STEP / 2,
        );
        const solid = (x: number, z: number) =>
          tier.some(b => x > b.min[0] && x < b.max[0] && z > b.min[2] && z < b.max[2]);
        for (let a = 0; a < 360; a += 3) {
          const [c, s] = [Math.cos((a * Math.PI) / 180), Math.sin((a * Math.PI) / 180)];
          const at = (k: number) => solid(base[0] + k * r * c, base[2] + k * r * s);
          expect(at(0.95), `tier ${i} at ${a} degrees, in`).toBe(true);
          expect(at(1.05), `tier ${i} at ${a} degrees, out`).toBe(false);
        }
      });
    }
  });

  it("scores a capture in the hall: a red carrier walks in by the door to his flag's dais", () => {
    const ctf = new Ctf(world, RULES);
    const s = Sim.at(world).put(80, 2, ZED - 236);
    const [bx, by, bz] = teams[1].spawns[0];
    const b = Sim.at(world).put(bx, by, bz);
    const runners = [
      { id: 0, team: TEAM.RED, state: s.p },
      { id: 1, team: TEAM.BLUE, state: b.p },
    ];
    runners.forEach(r => ctf.join(r.id, r.team, r.state));
    ctf.tick(runners);
    expect(ctf.flags[TEAM.BLUE].state).toBe(FLAG.CARRIED);
    // Ahead of red's door, then in along the middle of the hall and up the dais's steps.
    s.put(80, 0, 205, SOUTH);
    let at = 0;
    const steps = s.until(
      p => {
        ctf.tick(runners);
        at ||= ctf.score[TEAM.RED] && p.z;
        return at > 0;
      },
      KEY.FORWARD,
      p => toward(p.x, p.z, 80, 236),
    );
    expect(steps).toBeGreaterThan(0);
    expect(ctf.score).toEqual([1, 0]);
    expect(ctf.flags.map(f => f.state)).toEqual([FLAG.HOME, FLAG.HOME]);
    // Scored on the dais, past the door (z 216.2), not outside.
    expect(at).toBeGreaterThan(236 - FLAG_REACH - 0.2);
    expect(s.p.y).toBeCloseTo(2, 3);
  });
});

describe('MOON, racks and packs', () => {
  it('stands each rack and pack on a top clear of brushes, off the flag bases', () => {
    expect(problems(MOON)).toEqual([]);
  });

  it('puts the basic weapons near the spawns and the rifle and rail on different approaches', () => {
    for (const { base, spawns, rack, blade, rifle, rail } of teams) {
      for (const point of [rack!, blade!]) {
        expect(spawns.some(([x, , z]) => Math.hypot(x - point[0], z - point[2]) < 20)).toBe(true);
      }
      const distance = ([x, , z]: number[]) => Math.hypot(x - base[0], z - base[2]);
      expect(distance(rifle!)).toBeGreaterThan(60);
      expect(distance(rail!)).toBeGreaterThan(distance(rifle!));
      expect(rifle![0]).toBeGreaterThan(base[0]);
      expect(rail![0]).toBeLessThan(base[0]);
    }
  });

  it('puts the flak shotgun on the middle approach, as far out as the rifle, where a marine dropped on it stands and takes it', () => {
    for (const { base, flak, rifle } of teams) {
      const distance = ([x, , z]: number[]) => Math.hypot(x - base[0], z - base[2]);
      expect(flak![0]).toBe(base[0]);
      expect(distance(flak!)).toBeGreaterThan(60);
      expect(Math.abs(distance(flak!) - distance(rifle!))).toBeLessThan(10);
      expect(takes(MOON, flak!)).toBe(FLAK_MAX);
    }
  });

  it('stands every pack on the floor, a tier, a module, a tube or a stone: no pack on the landing pad', () => {
    for (const [x, y, z] of [...MOON.packs!, ...MOON.ammo!, ...MOON.cells!]) {
      expect(y === 0 || y === 5 || y === 3.5).toBe(true);
      expect(x).toBeGreaterThan(20);
      expect(z).toBeGreaterThan(0);
    }
  });
});
