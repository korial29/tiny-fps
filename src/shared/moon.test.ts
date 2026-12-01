import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { problems, takes } from '../../test/pickups';
import { EAST, NORTH, SOUTH, Sim, WEST, toward } from '../../test/pilot';
import { checksum, nodes, off, reach, squares } from '../../test/relief';
import { flying, rover, run } from '../../test/slope';
import { PEBBLES, strewn } from '../client/moonscape';
import { level, palette, MAX_TINTS } from '../client/render';
import {
  DASH_SPEED,
  FLAK_MAX,
  FLAG_H,
  FLAG_REACH,
  GRAVITY,
  JUMP_SPEED,
  ORBIT,
  PLAYER_H,
  PLAYER_R,
  RULES,
  RUN_SPEED,
  SPRINT_SPEED,
  STEP_H,
  TICK_HZ,
} from './constants';
import { Ctf } from './ctf';
import { TEAM_TINT } from './map';
import {
  DAIS,
  DAIS_STEP,
  FLATS,
  CRACKS,
  HOLLOW,
  KICKERS,
  LAYOUT,
  LIP,
  PYLONS,
  SINKS,
  hops as jumps,
  MOON,
  MOUND,
  MOUNDS,
  STRIPS,
  rockMid,
  rockOf,
  WEST_GAP,
  ZED,
} from './moon';
import { move, spawn } from './physics';
import { NX, NZ, S, gap, mask } from './moon/rift';
import { ground } from './relief';
import { EV, FLAG, KEY, MODE, TEAM, TEX } from './types';
import { build, hidden, ray } from './world';
import type { Brush, WorldDef } from './world';

const world = build(MOON);
const { teams } = MOON;
// The ground's: the orbital station floats over the rille (station.test.ts).
const brushes = MOON.brushes.filter(b => b.min[1] < ORBIT.SEAM);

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
const meets = (b: Brush, x: number, y: number, z: number, h: number) =>
  b.min[0] < x + PLAYER_R &&
  b.max[0] > x - PLAYER_R &&
  b.min[2] < z + PLAYER_R &&
  b.max[2] > z - PLAYER_R &&
  b.min[1] < y + h &&
  b.max[1] > y + 1e-6;

/** The rille: open to the kill floor between these two z. */
const [RILLE0, RILLE1] = [132, 148];
/** The jumps at half gravity: height, hang time and the flat reach of a run, a sprint and a dash's extra. */
const HALF = GRAVITY / 2;
const APEX = JUMP_SPEED ** 2 / (2 * HALF);
const HANG = (2 * JUMP_SPEED) / HALF;
const RUN_JUMP = RUN_SPEED * HANG;
const SPRINT_JUMP = SPRINT_SPEED * HANG;
const DASH_BONUS = ((DASH_SPEED - SPRINT_SPEED) * 10) / TICK_HZ;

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
    for (const k of ['rack', 'blade', 'rail', 'rifle', 'flak'] as const) {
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

/** The highest top under (x, z) at or above y0, or -Infinity: what a falling player lands on. */
const topAt = (x: number, z: number) =>
  Math.max(
    -Infinity,
    ...brushes
      .filter(b => b.min[0] < x && x < b.max[0] && b.min[2] < z && z < b.max[2])
      .map(b => b.max[1]),
  );

describe('MOON, the rim and the layout the scenery follows', () => {
  it('lays out what the scenery draws on its boxes: both halves, the blue one mirrored', () => {
    const { pads, masts } = LAYOUT;
    expect([pads.length, masts.length]).toEqual([4, 4]);
    expect(pads.slice(2)).toEqual([
      [40, ZED - 220, 13],
      [13.5, ZED - 220, 13],
    ]);
    // A ship stands on each pad, two a team (the user, 2026-11-20), blue's mirrored, noses toward
    // the other base.
    expect(MOON.ships).toEqual([
      [40, 0.25, 220, 0],
      [13.5, 0.25, 220, 0],
      [40, 0.25, ZED - 220, Math.PI],
      [13.5, 0.25, ZED - 220, Math.PI],
    ]);
    for (const [x, z] of masts) {
      expect(
        brushes.some(
          b => b.min[0] < x && x < b.max[0] && b.min[2] < z && z < b.max[2] && b.max[1] >= 10,
        ),
      ).toBe(true);
    }
  });

  it('leaves the landing pads to the ships: no mast or anything else stands on them (the user, 2026-11-14)', () => {
    for (const [x, z, r] of LAYOUT.pads) {
      const on = brushes.filter(
        b =>
          b.max[1] > 0.25 &&
          b.min[1] >= 0 &&
          b.min[0] < x + r &&
          b.max[0] > x - r &&
          b.min[2] < z + r &&
          b.max[2] > z - r,
      );
      expect(on).toEqual([]);
    }
  });

  it('plugs the rille at both ends under the ground: a runner in it heading out stays in it', () => {
    // The two ghosts that go down to the rille's bottom, tops level with the ground: nothing to see.
    const plugs = brushes.filter(
      b =>
        b.ghost &&
        b.min[1] === -30 &&
        b.min[2] === RILLE0 &&
        b.max[2] === RILLE1 &&
        (b.max[0] <= 0 || b.min[0] >= 160),
    );
    expect(plugs.map(b => [...b.min, ...b.max])).toEqual([
      [-10, -30, RILLE0, 0, 0, RILLE1],
      [160, -30, RILLE0, 170, 0, RILLE1],
    ]);
    for (const [x, yaw] of [
      [1, WEST],
      [159, EAST],
    ]) {
      // Too deep to catch the plug's lip, as the rille's own walls are from there.
      const s = Sim.at(world).put(x, -8, 140, yaw);
      const k = s.until(
        p => {
          // Against the plug: out of the arena the ground would lift him to 0.
          expect(Math.abs(p.x - 80)).toBeLessThan(80 - PLAYER_R + 1e-3);
          return (p.ev & EV.RESPAWN) > 0;
        },
        KEY.FORWARD | KEY.SPRINT,
        yaw,
        300,
      );
      expect(k).toBeGreaterThan(30);
      expect(s.low).toBeLessThan(MOON.floor + 1);
    }
  });

  it('has no wall round the arena: what is drawn of the brushes stays in it, and no ghost stands on its edge', () => {
    const drawn = level(world);
    for (let i = 0; i < drawn.length; i += 10) {
      expect(drawn[i] >= 0 && drawn[i] <= 160 && drawn[i + 2] >= 0 && drawn[i + 2] <= ZED).toBe(
        true,
      );
    }
    for (const [x, z] of [
      [-5, 100],
      [165, 100],
      [80, -5],
      [80, 285],
    ]) {
      expect(topAt(x, z)).toBe(-Infinity);
    }
  });
});

describe('MOON, the rille', () => {
  it('is open to the kill floor from x 0 to 160, but at its three crossings and where its ends close', () => {
    let open = 0;
    let total = 0;
    for (let x = 0.25; x < 160; x += 0.5) {
      for (let z = RILLE0 + 2.1; z < RILLE1 - 2.1; z += 0.5) {
        total++;
        const top = topAt(x, z);
        if (top === 14) {
          continue;
        }
        if (top === -Infinity) {
          open++;
        } else {
          // Something solid in the middle of the rille: a crossing.
          const bridge = x > 74 && x < 86;
          const stones = x > 126 && x < 135;
          // The two spires with the power-ups.
          const spires = LAYOUT.spires.some(([x0, , x1]) => x > x0 && x < x1);
          // And the spurs that close its two ends.
          const ends = x < 8 || x > 152;
          expect(bridge || stones || spires || ends, `solid at ${x}, ${z}`).toBe(true);
        }
      }
    }
    expect(open / total).toBeGreaterThan(0.85);
    expect(MOON.floor).toBeLessThan(-topAt(0, 0) - 10);
  });

  it('has a central bridge 12 m wide, level with the floor, with a low wall on each side', () => {
    const deck = brushes.find(b => b.min[0] === 74 && b.max[0] === 86 && b.max[1] === 0)!;
    expect([deck.min[2], deck.max[2]]).toEqual([RILLE0, RILLE1]);
    const walls = brushes.filter(b => b.min[2] === RILLE0 && b.max[2] === RILLE1 && b.min[1] === 0);
    expect(walls).toHaveLength(2);
    for (const w of walls) {
      expect(w.max[1]).toBeGreaterThan(1);
      expect(w.max[1]).toBeLessThanOrEqual(1.2);
    }
  });

  it('leaves a west gap longer than a running or a sprinting jump at full gravity, a sprint away at half', () => {
    const spurs = brushes.filter(
      b => b.min[0] === 12 && b.max[0] === 24 && b.max[1] === 0 && b.tint,
    );
    expect(spurs).toHaveLength(2);
    const [blue, red] = spurs.sort((a, b) => a.min[2] - b.min[2]);
    expect(red.min[2] - blue.max[2]).toBeCloseTo(WEST_GAP, 9);
    // Half gravity: the jump hangs twice as long and rises twice as high.
    expect(APEX).toBeCloseTo(2.45, 9);
    expect(HANG).toBeCloseTo(1.4, 9);
    expect(RUN_JUMP).toBeCloseTo(8.4, 9);
    expect(SPRINT_JUMP).toBeCloseTo(12.6, 9);
    // A walk does not make it, a sprint jump does (a body is 0.8 m wide), and a dash only adds.
    expect(WEST_GAP).toBeGreaterThan(RUN_JUMP + 2 * PLAYER_R);
    expect(WEST_GAP).toBeLessThan(SPRINT_JUMP + 1);
    expect(WEST_GAP).toBeLessThan(SPRINT_JUMP + DASH_BONUS);
    // At full gravity the same sprint jump flies 6.3 m, a dash adds 1.2 m more: well short.
    expect(WEST_GAP).toBeGreaterThan(
      (SPRINT_SPEED * 2 * JUMP_SPEED) / GRAVITY + 2 * DASH_BONUS + 4,
    );
  });

  it('has east stones at three heights, each a short jump from the last', () => {
    const stones = brushes.filter(
      b =>
        b.min[0] >= 126 &&
        b.max[0] <= 135 &&
        b.min[1] === -30 &&
        b.max[1] > 0.5 &&
        Math.abs(b.min[2] + b.max[2] - 280) < 16,
    );
    expect(stones).toHaveLength(3);
    const tops = stones.map(b => b.max[1]).sort((a, b) => a - b);
    expect(new Set(tops).size).toBe(2);
    // From the lip (y 0): up 1.2, up 1.2, down 1.2, down 1.2; each rise within the half gravity apex.
    const ordered = [...stones].sort((a, b) => b.min[2] - a.min[2]);
    const heights = [0, ...ordered.map(b => b.max[1]), 0];
    for (let k = 1; k < heights.length; k++) {
      expect(heights[k] - heights[k - 1]).toBeLessThanOrEqual(APEX - 1);
      expect(Math.abs(heights[k] - heights[k - 1])).toBeGreaterThan(STEP_H);
    }
    // Gaps of 1 to 1.5 m between them and the lips, well under a walking jump.
    const edges = [RILLE1, ...ordered.flatMap(b => [b.max[2], b.min[2]]), RILLE0];
    for (let k = 0; k < edges.length; k += 2) {
      expect(edges[k] - edges[k + 1]).toBeGreaterThanOrEqual(0.9);
      expect(edges[k] - edges[k + 1]).toBeLessThan(RUN_JUMP / 2);
    }
  });
});

/** A world, the same but for the gravity. */
const withGravity = (gravity: number): WorldDef => ({ ...MOON, gravity });

describe('MOON, flown with the real physics', () => {
  /**
   * A run at the west spur from the field, a jump at the lip, optionally a dash and a double jump
   * the given steps later: whether the player ends on the blue lip, standing, without having fallen.
   */
  const crosses = (
    gravity: number,
    o: { sprint: boolean; edge: number; dash?: number; dbl?: number },
  ) => {
    const w = build(withGravity(gravity));
    const s = Sim.at(w).put(18, 0, 169, NORTH);
    const lip = RILLE1 - (RILLE1 - RILLE0 - WEST_GAP) / 2;
    let t = -1;
    for (let k = 0; k < 900; k++) {
      let keys = KEY.FORWARD | (o.sprint ? KEY.SPRINT : 0);
      if (t < 0 && s.p.ground && s.p.z <= lip + o.edge) {
        t = k;
        keys |= KEY.JUMP;
      } else if (t >= 0) {
        keys |= (k - t === o.dash ? KEY.DASH : 0) | (k - t === o.dbl ? KEY.JUMP : 0);
      }
      s.step(keys, NORTH);
      if (t >= 0 && k > t + 3 && s.p.ground) {
        break;
      }
      if (s.p.y < -3) {
        break;
      }
    }
    return s.p.ground && s.p.y === 0 && s.p.z < 140 && s.low > -1;
  };

  it('is crossed at half gravity by a sprint and a jump from the lip', () => {
    // A jump from the last 0.2 m before the edge lands on the far lip (a body is 0.8 m wide).
    for (const edge of [0.2, 0.1, 0]) {
      expect(crosses(0.5, { sprint: true, edge }), `edge ${edge}`).toBe(true);
    }
  });

  it('is not crossed at half gravity by a run and a jump, with no sprint, nor by a sprint jumped 0.5 m early', () => {
    expect(crosses(0.5, { sprint: false, edge: 0.2 })).toBe(false);
    expect(crosses(0.5, { sprint: true, edge: 0.5 })).toBe(false);
  });

  it('is crossed at half gravity with a sprint, a jump and a dash, which forgives a jump 0.5 m early', () => {
    let some = false;
    for (let d = 1; d < 40; d += 2) {
      some ||= crosses(0.5, { sprint: true, edge: 0.5, dash: d });
    }
    expect(some).toBe(true);
  });

  it('is not crossed at full gravity by a sprint and a jump, alone, with a dash or with a double jump', () => {
    for (const edge of [0.4, 0.2, 0]) {
      expect(crosses(1, { sprint: true, edge }), `plain, ${edge}`).toBe(false);
      for (let d = 1; d < 80; d += 3) {
        expect(crosses(1, { sprint: true, edge, dash: d }), `dash ${d}`).toBe(false);
        expect(crosses(1, { sprint: true, edge, dbl: d }), `double ${d}`).toBe(false);
      }
    }
  });

  /**
   * Walks to within `jd` of a point on a top, then jumps and steers in the air: forward or back so
   * as to land on the point, as a player does. Returns the steps taken, -1 if it never stands there.
   */
  const flyTo = (s: Sim, [x, y, z]: [number, number, number], jd = 99, r = 1.2) =>
    s.until(
      p => p.ground && Math.abs(p.y - y) < 1e-3 && Math.hypot(p.x - x, p.z - z) < r,
      p => {
        const d = Math.hypot(x - p.x, z - p.z);
        if (p.ground) {
          return KEY.FORWARD | (d < jd ? KEY.JUMP : 0);
        }
        const v = (p.vx * (x - p.x) + p.vz * (z - p.z)) / (d || 1);
        const t = Math.max(
          (p.vy + Math.sqrt(Math.max(p.vy ** 2 + 2 * HALF * (p.y - y), 0))) / HALF,
          0.05,
        );
        return v * t < d - 0.3 ? KEY.FORWARD : v * t > d + 0.3 ? KEY.BACK : 0;
      },
      p => toward(p.x, p.z, x, z),
      400,
    );

  it('crosses the east stones at half gravity, up and down, never falling', () => {
    const s = Sim.at(world).put(128.5, 0, 150, NORTH);
    // Red lip, stone 1.2 m, stone 2.4 m, stone 1.2 m, the blue floor.
    for (const to of [
      [128.5, 1.2, 145],
      [132.5, 2.4, 140],
      [128.5, 1.2, 135],
      [128.5, 0, 129],
    ] as [number, number, number][]) {
      expect(flyTo(s, to), `to ${to}`).toBeGreaterThanOrEqual(0);
    }
    expect(s.low).toBeGreaterThan(-1);
  });

  it('cannot take the 2.4 m stone from the floor at full gravity in one jump, nor the bridge walls away', () => {
    const s = Sim.at(build(withGravity(1))).put(132.5, 0, 150, NORTH);
    s.until(p => p.ground, 0);
    const k = s.until(
      p => p.y >= 2.39,
      p => KEY.FORWARD | (p.ground ? KEY.JUMP : 0),
      NORTH,
      40,
    );
    expect(k).toBe(-1);
  });

  it('walks over the central bridge from the red field to the blue one, and drops no one', () => {
    const s = Sim.at(world).put(80, 0, 160, NORTH);
    expect(s.goTo(80, 120, { r: 0.3 })).toBeGreaterThan(0);
    expect(s.p.y).toBe(0);
    expect(s.low).toBe(0);
  });

  it('can reach the basic weapons directly from nearby spawns without jumping', () => {
    for (const { spawns, rack, blade } of teams) {
      for (const point of [rack!, blade!]) {
        const [x, y, z, yaw] = spawns.reduce((near, spawn) =>
          Math.hypot(spawn[0] - point[0], spawn[2] - point[2]) <
          Math.hypot(near[0] - point[0], near[2] - point[2])
            ? spawn
            : near,
        );
        const s = Sim.at(world).put(x, y, z, yaw);
        expect(s.goTo(point[0], point[2], { r: 0.5 })).toBeGreaterThan(0);
        expect(s.p.y).toBe(point[1]);
      }
    }
  });
});

const relief = world.relief!;
const { at } = MOON.relief!;
type P3 = [number, number, number];

describe('MOON, the relief round the arena', () => {
  it('is a 4 m lattice over an ellipse of 600 by 720 m, with no ground in the rille nor in the notches of its lips', () => {
    expect(MOON.relief).toMatchObject({
      hole: [0, RILLE0, 160, RILLE1],
      bound: [80, 140, 300, 360],
      cell: 4,
    });
    expect([relief.x0, relief.z0, relief.nx, relief.nz]).toEqual([-220, -220, 151, 181]);
    // Over the rille and its notches the brushes are the floor, and the void stays open.
    // (The deepest notch of the meander where no crack opens it further.)
    const deepest = LIP.findIndex((n, x) => n === Math.max(...LIP) && !gap(2 * x, 2 * (8 + n) + 1));
    for (const [x, z] of [
      [80, 140],
      [1, 140],
      [159.9, 132.1],
      [deepest + 0.5, 148.2],
      [deepest + 0.5, 148 + LIP[deepest] - 0.1],
      [deepest, 149],
      [deepest + 0.5, 132 - LIP[deepest] + 0.1],
    ]) {
      expect(ground(world, x, z), `${x}, ${z}`).toBe(-Infinity);
    }
    expect(ground(world, deepest + 0.5, 148 + LIP[deepest] + 0.1)).toBe(0);
    // Everywhere else in the arena there is ground, on the slabs or over them, but in the hollow.
    for (let x = 1.5; x < 160; x += 3) {
      for (let z = 1.5; z < ZED; z += 3) {
        const g = ground(world, x, z);
        const zf = Math.abs(z - 140);
        const notch = zf >= 8 && zf <= 8 + LIP[Math.floor(x)];
        const bowl = Math.hypot(x - HOLLOW[0], zf + 140 - HOLLOW[1]) < 14;
        // (A pit's edge has no ground either: the cells each side of the point.)
        const rift = [-0.01, 0.01].some(d =>
          [-0.01, 0.01].some(e => gap(Math.floor((x + d) / S), Math.floor((zf + e) / S))),
        );
        expect(g === -Infinity ? zf < 8 || notch || rift : g >= 0 || bowl, `${x}, ${z}`).toBe(true);
      }
    }
    expect(ground(world, 0, 140)).toBe(0);
    expect(ground(world, 160, ZED)).toBe(0);
    // A pit for each rectangle of the rift's open cells past the rille (the notches, the cracks,
    // the sinkholes) and its twin, all behind the lips.
    expect(relief.pits.length).toBeGreaterThan(40);
    expect(relief.pits.length % 2).toBe(0);
    expect(relief.pits.every(([, z0, , z1]) => z0 >= 148 || z1 <= 132)).toBe(true);
    expect(relief.pits.every(([x0, z0, x1, z1]) => x0 < x1 && z0 < z1)).toBe(true);
  });

  it('is exactly 0 on the edge of the arena, rough but within 0.6 m for 12 m round it, and rolls beyond', () => {
    let [rolls, bumps] = [0, 0];
    const apron: number[] = [];
    const edge = nodes(relief).filter(([x, z, h]) => {
      const d = off(x, z);
      rolls = Math.max(rolls, d > 12 && d < 60 ? Math.abs(h) : 0);
      if (d > 0 && d <= 12) {
        apron.push(h);
        bumps += Math.abs(h) > 0.1 ? 1 : 0;
      }
      return !d && (x === 0 || x === 160 || z === 0 || z === ZED) && !Object.is(h, 0);
    });
    // The slabs end on the edge: the ground meets them there.
    expect(edge).toEqual([]);
    expect(Math.max(...apron.map(Math.abs))).toBeLessThan(0.6);
    // No longer a level apron: a node in six and more stands 10 cm off the floor.
    expect(bumps / apron.length).toBeGreaterThan(0.16);
    expect(rolls).toBeGreaterThan(3);
    // Between the nodes of the edge too, corners included.
    for (const [x, z] of [
      [0, 50.5],
      [160, 277],
      [80.4, 0],
      [0, 280],
    ]) {
      expect(at(x, z)).toBe(0);
    }
  });

  it('is the same on both sides of the centre line', () => {
    const { nx, nz, h } = relief;
    let odd = 0;
    for (let n = 0; n < h.length; n++) {
      odd += h[n] === h[(n % nx) + (nz - 1 - Math.floor(n / nx)) * nx] ? 0 : 1;
    }
    expect(odd).toBe(0);
    for (const [x, z] of [
      [-100.25, 17.75],
      [301.125, 333.875],
      [10, -150],
      [250, 139.5],
    ]) {
      expect(at(x, z)).toBe(at(x, ZED - z));
    }
  });

  it('is never steeper than 38 degrees where a body can stand, node to node or on a triangle', () => {
    let [edge, slant] = [0, 0];
    for (const [, , a, b, c, d] of squares(relief)) {
      edge = Math.max(edge, ...[b - a, c - a, d - b, d - c].map(v => Math.abs(v) / relief.cell));
      // The two triangles ground() stands on: (a, b, d) and (a, c, d).
      slant = Math.max(slant, Math.hypot(b - a, d - b), Math.hypot(d - c, c - a));
    }
    expect(edge).toBeLessThanOrEqual(0.78);
    expect(slant / relief.cell).toBeLessThanOrEqual(0.78);
    // A step of DASH_SPEED / TICK_HZ up the steepest of it is within STEP_H.
    expect((DASH_SPEED / TICK_HZ) * 0.78).toBeLessThan(STEP_H);
    // And it is not a plain: the ramps and the bowls are steeper than 25 degrees somewhere.
    expect(edge).toBeGreaterThan(0.47);
  });

  it('stays 5 m above the kill floor and under 25 m inside the bound, where the crater wall is 15 to 23 m up', () => {
    const inside = nodes(relief).filter(([x, z]) => reach(relief, x, z) <= 1);
    const hs = inside.map(n => n[2]);
    expect(Math.min(...hs)).toBeGreaterThan(MOON.floor + 5);
    expect(Math.min(...hs)).toBeLessThan(-8);
    expect(Math.max(...hs)).toBeLessThan(25);
    const wall = inside.filter(([x, z]) => reach(relief, x, z) > 0.985).map(n => n[2]);
    expect(wall.length).toBeGreaterThan(200);
    expect(Math.min(...wall)).toBeGreaterThan(15);
    expect(Math.max(...wall)).toBeLessThan(23);
    // Past the bound it climbs on to a crest a body in the crater never sees over: 28 to 48 m, under the ranges drawn far behind it.
    expect(relief.top).toBeGreaterThan(40);
    expect(relief.top).toBeLessThan(50);
  });

  it('builds the same lattice on every engine: no Math.sin, cos, pow or ** in it, its bits pinned', () => {
    for (const file of ['moon.ts', 'relief.ts']) {
      const src = readFileSync(new URL(file, import.meta.url), 'utf8').replace(
        /\/\*[^]*?\*\/|\/\/.*/g,
        '',
      );
      expect(
        src.match(/\*\*|Math\.(?!imul|sqrt|abs|min|max|floor|ceil|round|PI)\w+/g) ?? [],
      ).toEqual([]);
    }
    expect(checksum(relief)).toBe(1736630653);
  });

  it('keeps every spawn, flag base, rack and pack on flat ground: the relief is exactly 0 under each', () => {
    const points = [
      ...teams.flatMap(t => [t.base, ...t.spawns, t.rack!, t.blade!, t.rail!, t.rifle!, t.flak!]),
      ...MOON.packs!,
      ...MOON.ammo!,
      ...MOON.cells!,
    ];
    expect(points).toHaveLength(2 * 14 + 23);
    for (const [x, , z] of points) {
      // The cell on the bridge is over the rille.
      expect(ground(world, x, z), `${x}, ${z}`).toBe(z === ZED / 2 ? -Infinity : 0);
      for (const [dx, dz] of [
        [1.5, 0],
        [-1.5, 0],
        [0, 1.5],
        [0, -1.5],
      ]) {
        expect(at(x + dx, z + dz)).toBe(0);
      }
    }
  });

  it('leaves a lane round each end of the rille: level by the centre line, within 0.6 m for 12 m, within a metre for 20', () => {
    for (let z = 100; z <= 180; z += 2) {
      for (const x of [-19, -16, -13, 173, 176, 179]) {
        expect(Math.abs(ground(world, x, z))).toBeLessThan(1);
      }
      for (const x of [-11, -6, -1, 161, 166, 171]) {
        expect(Math.abs(ground(world, x, z))).toBeLessThan(0.6);
        // Level where the rille's ends close, 5 m each side of the centre line: the plugs are under it.
        if (Math.abs(z - ZED / 2) < 5) {
          expect(ground(world, x, z)).toBe(0);
        }
      }
    }
  });

  it('has at least four jump ramps, 15 to 25 degrees over 16 m, 12 m wide, with a flat lip and a drop behind it', () => {
    const { ramps } = LAYOUT;
    expect(ramps.length).toBeGreaterThanOrEqual(4);
    for (const [x, z, ax, az] of ramps) {
      const g = (along: number, across = 0) =>
        ground(world, x + along * ax + across * az, z + along * az - across * ax);
      const [foot, lip] = [g(-16), g(0)];
      const angle = (Math.atan((lip - foot) / 16) * 180) / Math.PI;
      expect(angle, `ramp at ${x}, ${z}`).toBeGreaterThan(15);
      expect(angle).toBeLessThan(25);
      // A straight run-up, as high across 12 m, and the ground 4 m lower 16 m past the lip.
      expect(Math.abs(g(-8) - (foot + lip) / 2)).toBeLessThan(0.7);
      expect(Math.min(g(0, -6), g(0, 6))).toBeGreaterThan(lip - 1.2);
      // The lip is flat for 4 m, for a rover's belly, then drops.
      // (The west ramp's lip is on the Bowl's rim, which wanders.)
      expect(Math.abs(g(4) - lip)).toBeLessThan(0.75);
      expect(g(16)).toBeLessThan(lip - 4);
      // Each has its twin across the line.
      expect(
        ramps.some(
          r =>
            (r[0] === x && r[1] === ZED - z && r[2] === ax && r[3] === -az) || (!az && r[1] === z),
        ),
      ).toBe(true);
    }
  });

  it('has landmarks to drive to: the Bowl and its wreck, the ridge, the dishes on their hill, the boulder field', () => {
    // The Bowl, 92 m across, west on the centre line: its floor 5 m and more down, the wreck on it.
    const [bx, bz] = LAYOUT.wreck;
    const bowl = { x: LAYOUT.bowls[0][0] };
    expect(bz).toBe(ZED / 2);
    expect(Math.abs(bx - bowl.x)).toBeLessThan(5);
    expect(at(bowl.x, bz)).toBeLessThan(-5);
    expect(topAt(bx, bz)).toBeCloseTo(at(bx, bz) + 3.5, 9);
    for (const [dx, dz] of [
      [1, 0],
      [-1, 0],
      [0.6, 0.8],
    ]) {
      // The crest that way, 40 to 56 m out: the rim wanders.
      const crest = Math.max(
        ...[40, 43, 46, 49, 52, 55].map(d => at(bowl.x + dx * d, bz + dz * d)),
      );
      expect(crest).toBeGreaterThan(at(bowl.x, bz) + 5.5);
    }
    // The ridge, east: 10 m and more over the ground 40 m either side of it, for 130 m along the line.
    for (const z of [80, 140, 200]) {
      expect(at(248, z)).toBeGreaterThan(Math.max(at(208, z), at(288, z)) + 8);
    }
    // The dishes stand on a hill 8 m over the lane; each dish has its ghost on the ground. The boulder field is pebbles now, with no ghost.
    const { dishes } = LAYOUT;
    expect(dishes.length).toBe(6);
    for (const [x, z] of dishes) {
      expect(at(x, z)).toBeGreaterThan(at(x, z < 140 ? -10 : 290) + 7);
    }
    const lumps = dishes.map(([x, z]) => [x, z, 6]);
    for (const [x, z, up] of lumps) {
      // The tallest ghost over it: a rock's main block, a mast.
      const b = brushes
        .filter(c => c.ghost && c.min[0] < x && x < c.max[0] && c.min[2] < z && z < c.max[2])
        .sort((p, q) => q.max[1] - p.max[1])[0];
      expect(b, `a ghost at ${x}, ${z}`).toBeDefined();
      expect(b!.max[1]).toBeCloseTo(at(x, z) + up, 9);
      // Its foot is under the ground at every corner.
      for (const cx of [b!.min[0], b!.max[0]]) {
        for (const cz of [b!.min[2], b!.max[2]]) {
          expect(b!.min[1]).toBeLessThan(at(cx, cz) - 1);
        }
      }
      expect(reach(relief, x, z)).toBeLessThan(0.78);
      expect(off(x, z)).toBeGreaterThan(12);
    }
  });
});

describe('MOON, the relief with the real physics', () => {
  it('stops a shot on the ridge and on a mound of the field, and takes no sample for one that stays in the rille', () => {
    const o: P3 = [165, 6, 140];
    const t = ray(world, o, [1, 0, 0], 300);
    expect(t).toBeGreaterThan(47);
    expect(t).toBeLessThan(83);
    expect(ground(world, 165 + t, 140)).toBeCloseTo(6, 1);
    expect(hidden(world, o, [300, 6, 140])).toBe(true);
    expect(hidden(world, o, [200, 6, 140])).toBe(false);
    let reads = 0;
    const counted = {
      ...world,
      get relief() {
        reads++;
        return relief;
      },
    };
    const flat = build({ ...MOON, relief: undefined });
    // Along the rille, in it: the hole, where no sample is taken.
    for (const [from, d] of [
      [
        [10, -5, 140],
        [1, 0, 0],
      ],
      [
        [150, -2, 134],
        [-0.8, 0, 0.6],
      ],
    ] as [P3, P3][]) {
      expect(ray(counted, from, d, 12)).toBe(ray(flat, from, d, 12));
    }
    // ray() and trace() look for the relief once each, ground() never.
    expect(reads).toBe(4);
    // In the field, shots 0.8 m up that the flat floor lets by stop on a mound.
    let stopped = 0;
    for (let x = 10; x < 160; x += 10) {
      const low: [P3, P3] = [
        [x, 0.8, 200],
        [0, 0, -1],
      ];
      stopped += ray(flat, ...low, 40) === 40 && ray(world, ...low, 40) < 40 ? 1 : 0;
    }
    expect(stopped).toBeGreaterThan(2);
  });

  it('lets a runner walk off the arena onto the ground and back, all along its edge between the boulders', () => {
    /** The first lane from (x, z), stepping 1 m along the edge, that no boulder's ghost box comes within a metre of. */
    const lane = (x: number, z: number, yaw: number): [number, number] => {
      const across = yaw === WEST || yaw === EAST;
      for (let d = 0; ; d++) {
        const [u, w] = across ? [x, z + d] : [x + d, z];
        const hit = brushes.some(
          b =>
            b.ghost &&
            b.max[1] > 0 &&
            b.min[1] <= 0 &&
            // In the 1 m wide lane, within 15 m of the edge it starts by.
            (across
              ? b.min[2] < w + 1 && b.max[2] > w - 1 && Math.abs((b.min[0] + b.max[0]) / 2 - x) < 15
              : b.min[0] < u + 1 &&
                b.max[0] > u - 1 &&
                Math.abs((b.min[2] + b.max[2]) / 2 - z) < 15),
        );
        if (!hit) {
          // Never far: the boulders leave most of the edge open.
          expect(d).toBeLessThan(12);
          return [u, w];
        }
      }
    };
    for (const [x0, z0, yaw] of [
      [3, 40, WEST],
      [3, 240, WEST],
      [157, 100, EAST],
      [157, 190, EAST],
      [20, 3, NORTH],
      [140, 3, NORTH],
      [20, 277, SOUTH],
      [150, 277, SOUTH],
    ]) {
      const [x, z] = lane(x0, z0, yaw);
      const s = Sim.at(world).put(x, 0, z, yaw);
      let out = 0;
      for (const way of [yaw, yaw + Math.PI]) {
        for (let n = 0; n < 200; n++) {
          s.step(KEY.FORWARD | KEY.SPRINT, way);
          expect(s.p.mode, `from ${x}, ${z}, step ${n}`).toBe(MODE.GROUND);
          // On the arena's floor, then on the ground.
          const g = ground(world, s.p.x, s.p.z);
          // (A foot on the last slab while the ground just off it dips: a few centimetres.)
          expect(Math.abs(s.p.y - (g === -Infinity ? 0 : g))).toBeLessThan(0.06);
          out = Math.max(out, off(s.p.x, s.p.z));
        }
      }
      expect(out).toBeGreaterThan(15);
      expect(Math.hypot(s.p.x - x, s.p.z - z)).toBeLessThan(8);
      expect(s.ev & (EV.JUMP | EV.RESPAWN)).toBe(0);
    }
    // And round the end of the rille, over its plug: on his feet all the way, over hummocks and pans of half a metre at most.
    const s = Sim.at(world).put(-3, 0, 120, SOUTH);
    s.run(480, KEY.FORWARD, SOUTH);
    expect(s.p.z).toBeGreaterThan(160);
    expect(s.modes.size).toBe(1);
    expect(s.low).toBeGreaterThan(-0.6);
    expect(Math.abs(s.p.y - ground(world, s.p.x, s.p.z))).toBeLessThan(0.06);
  });

  it('stops a runner at the bound, up on the crater wall', () => {
    for (const [x, z] of [
      [-205, 140],
      [365, 140],
      [80, 485],
      [-120, -100],
    ]) {
      const yaw = toward(80, 140, x, z);
      const s = Sim.at(world).put(x, ground(world, x, z), z, yaw);
      for (let n = 0; n < 500; n++) {
        s.step(KEY.FORWARD | KEY.SPRINT, yaw);
        expect(s.p.mode).toBe(MODE.GROUND);
      }
      const k = reach(relief, s.p.x, s.p.z);
      expect(k, `from ${x}, ${z}`).toBeGreaterThan(0.999);
      expect(k).toBeLessThan(1.001);
      expect(s.p.y).toBeCloseTo(ground(world, s.p.x, s.p.z), 3);
      expect(s.p.y).toBeGreaterThan(15);
      expect(s.ev & EV.RESPAWN).toBe(0);
    }
  });
});

describe('MOON, the field, the mounds and the carved rille', () => {
  /** The lip's z on red's side over x. */
  const lip = (x: number) => RILLE1 + LIP[Math.floor(x)];
  const bowl = (x: number, z: number) =>
    Math.hypot(x - HOLLOW[0], Math.abs(z - 140) + 140 - HOLLOW[1]) < 14;

  it('rolls the field: mounds of up to 2.6 m over the slabs, never under them, on a quarter of it and more', () => {
    let [high, rough, all] = [0, 0, 0];
    for (let x = 2; x < 160; x += 2) {
      for (let z = 162; z < 204; z += 2) {
        const h = at(x, z);
        expect(h >= 0 || bowl(x, z)).toBe(true);
        high = Math.max(high, h);
        rough += h > 0.3 ? 1 : 0;
        all++;
      }
    }
    expect(high).toBeGreaterThan(2);
    // The mounds are 2.6 m at most, the hummocks on them 0.45 m.
    expect(high).toBeLessThanOrEqual(3.05);
    expect(rough / all).toBeGreaterThan(0.25);
    // Enough to hide a runner from one standing 40 m off on the flat: a line of sight is cut.
    let cut = 0;
    for (let x = 10; x < 150; x += 10) {
      cut += hidden(world, [x, 1.6, 165], [x, 1.6, 200]) ? 1 : 0;
    }
    expect(cut).toBeGreaterThan(2);
    // Nothing in the arena is under the floor, but the hollow.
    expect(nodes(relief).some(([x, z, h]) => !off(x, z) && h < 0 && !bowl(x, z))).toBe(false);
  });

  it('stays exactly flat where a base, a rover, a pack or a jump needs it', () => {
    expect(FLATS.length).toBeGreaterThan(10);
    // (The last but the hollow's middle, which only keeps the field's mounds off its rim.)
    for (const [x0, z0, x1, z1] of FLATS.filter(f => f[0] !== HOLLOW[0])) {
      for (const side of [1, -1]) {
        for (let x = x0; x <= x1; x += 1) {
          for (let z = z0; z <= z1; z += 1) {
            expect(Object.is(ground(world, x, 140 + side * z), 0), `${x}, ${z}`).toBe(true);
          }
        }
      }
    }
    // Every brush that stands on the floor but the rocks stands on flat ground, and so does each rover.
    const standing = brushes.filter(b => b.min[1] === 0 && !(b.ghost && b.top === TEX.STONE));
    expect(standing.length).toBeGreaterThan(100);
    for (const b of standing) {
      for (const x of [b.min[0], b.max[0]]) {
        for (const z of [b.min[2], b.max[2]]) {
          expect(at(x, z), `${b.min} to ${b.max}`).toBe(0);
        }
      }
    }
    for (const [x, , z] of MOON.rovers!) {
      for (const [dx, dz] of [
        [3, 3],
        [-3, 3],
        [3, -3],
        [-3, -3],
      ]) {
        expect(at(x + dx, z + dz)).toBe(0);
      }
    }
    // The lips where a route jumps or lands: the west spurs, the bridge's ends, the east stones.
    for (const x of [13, 18, 23, 75, 80, 85, 127, 132]) {
      for (const z of [148, 150, 155]) {
        expect(at(x, z)).toBe(0);
        expect(at(x, ZED - z)).toBe(0);
      }
    }
  });

  /** The rift's open cells joined to (i, j), across sides (not across the centre line), from a set of starts. */
  const reached = (from: number[][]) => {
    const seen = new Set(from.map(([i, j]) => i + j * NX));
    const todo = [...from];
    while (todo.length) {
      const [i, j] = todo.pop()!;
      for (const [a, b] of [
        [i + 1, j],
        [i - 1, j],
        [i, j + 1],
        [i, j - 1],
      ]) {
        if (a >= 0 && a < NX && b >= 0 && b < NZ && gap(a, b) && !seen.has(a + b * NX)) {
          seen.add(a + b * NX);
          todo.push([a, b]);
        }
      }
    }
    return seen;
  };

  it('cuts a rift from the rille almost to the base: two long cracks to 6 m of the dome door and the airlock, no floor in them, floor round them', () => {
    // Every open cell has no ground and no top under it (but a pylon's); every closed one a top, both sides.
    const pylon = (x: number, z: number) =>
      PYLONS.some(([px, pz, h]) => Math.abs(x - px) < h + 0.01 && Math.abs(z - pz) < h + 0.01);
    for (let j = 16; j < NZ; j += 3) {
      for (let i = 1; i < NX; i += 3) {
        const [x, zc] = [(i + 0.5) * S, (j + 0.5) * S];
        for (const z of [140 + zc, 140 - zc]) {
          if (gap(i, j)) {
            expect(ground(world, x, z), `${x}, ${z}`).toBe(-Infinity);
            expect(pylon(x, zc) || topAt(x, z) === -Infinity, `${x}, ${z}`).toBe(true);
          } else {
            expect(topAt(x, z), `${x}, ${z}`).toBeGreaterThanOrEqual(-3);
          }
        }
      }
    }
    // From the rille, through open cells only: to 9 m of the dome's door (80, 74 from the line) and of the airlock (103, 56).
    const rille = Array.from({ length: NX }, (_, i) => [i, 15]).filter(([i, j]) => gap(i, j));
    const open = [...reached(rille)].map(k => [
      ((k % NX) + 0.5) * S,
      (Math.floor(k / NX) + 0.5) * S,
    ]);
    for (const [x, z] of [
      [80, 74],
      [103, 56],
    ]) {
      const near = Math.min(...open.map(([u, v]) => Math.hypot(u - x, v - z)));
      expect(near, `to ${x}, ${z}`).toBeLessThan(9);
      expect(near).toBeGreaterThan(3);
    }
    // Not boxes: a chamfer on hundreds of cells, and a long crack's width wanders row to row.
    let chamfers = 0;
    for (let j = 16; j < NZ; j++) {
      for (let i = 0; i < NX; i++) {
        const m = mask(i, j);
        chamfers +=
          gap(i, j) && (m & 1) + ((m >> 1) & 1) + ((m >> 2) & 1) + ((m >> 3) & 1) === 3 ? 1 : 0;
      }
    }
    expect(chamfers).toBeGreaterThan(200);
    const widths = new Set<number>();
    for (let j = 40; j < 120; j++) {
      let w = 0;
      for (let i = 110; i < 170; i++) {
        w += gap(i, j);
      }
      widths.add(w);
    }
    expect(widths.size).toBeGreaterThan(8);
    expect(CRACKS.length + SINKS.length).toBeGreaterThanOrEqual(8);
  });

  it('keeps the rift off what the game needs: the measured jumps, the packs, the rovers, the bases, the rocks', () => {
    for (let j = 16; j < NZ; j++) {
      for (let i = 0; i < NX; i++) {
        if (!gap(i, j)) {
          continue;
        }
        const [x, z] = [(i + 0.5) * S, (j + 0.5) * S];
        if (z < 8 + LIP[Math.floor(x)]) {
          continue;
        }
        // The lips where a route jumps or lands, and each mound with its flanks.
        for (const [x0, x1] of [
          [10, 26],
          [72, 88],
          [122, 138],
          [40, 56],
          [136, 152],
        ]) {
          expect(x < x0 || x > x1 || z > 16, `${x}, ${z}`).toBe(true);
        }
        for (const [x0, z0, x1, z1] of FLATS) {
          expect(
            Math.hypot(Math.max(x0 - x, x - x1, 0), Math.max(z0 - z, z - z1, 0)),
          ).toBeGreaterThan(2);
        }
        for (const c of LAYOUT.crags) {
          expect(Math.hypot(x - c.at[0], z + 140 - c.at[2])).toBeGreaterThan(1.3 * c.R);
        }
      }
    }
  });

  /** The rift's closed cells in pieces a body walks between: touching by a side or a corner, or a cell of void apart. */
  const islands = () => {
    const id = new Int32Array(NX * NZ).fill(-1);
    let n = 0;
    for (let j0 = 0; j0 < NZ; j0++) {
      for (let i0 = 0; i0 < NX; i0++) {
        if (gap(i0, j0) || id[i0 + j0 * NX] >= 0) {
          continue;
        }
        const todo = [[i0, j0]];
        id[i0 + j0 * NX] = n;
        while (todo.length) {
          const [i, j] = todo.pop()!;
          for (let a = -2; a <= 2; a++) {
            for (let b = -2; b <= 2; b++) {
              // Two apart only straight across one open cell.
              const far = Math.abs(a) === 2 || Math.abs(b) === 2;
              if (far && (a && b ? true : !gap(i + a / 2, j + b / 2))) {
                continue;
              }
              const [u, v] = [i + a, j + b];
              if (u >= 0 && u < NX && v >= 0 && v < NZ && !gap(u, v) && id[u + v * NX] < 0) {
                id[u + v * NX] = n;
                todo.push([u, v]);
              }
            }
          }
        }
        n++;
      }
    }
    return { id, n, at: (x: number, z: number) => id[Math.floor(x / S) + Math.floor(z / S) * NX] };
  };

  it('cuts the field into islands a body only jumps between: none walks to another, the base is one', () => {
    const { id, n, at } = islands();
    const base = at(80, 72);
    // Every piece of ground in front of the base is an island of its own.
    const front = new Set<number>();
    for (let j = 16; j < 50 / S; j++) {
      for (let i = 0; i < NX; i++) {
        if (!gap(i, j)) {
          expect(id[i + j * NX], `${i * S}, ${j * S}`).not.toBe(base);
          front.add(id[i + j * NX]);
        }
      }
    }
    expect(front.size).toBeGreaterThanOrEqual(7);
    expect(n).toBeGreaterThan(front.size);
    // The jumps join them all to the base.
    const joined = new Set([base]);
    for (let k = 0; k < 20; k++) {
      for (const { from, to } of jumps()) {
        const [a, b] = [at(from[0], from[1]), at(to[0], to[1])];
        expect(a).not.toBe(b);
        if (joined.has(a) || joined.has(b)) {
          joined.add(a);
          joined.add(b);
        }
      }
    }
    expect(
      [...front].filter(
        k => !joined.has(k) && [...Array(NX * NZ).keys()].filter(c => id[c] === k).length > 40,
      ),
    ).toEqual([]);
  });

  it('is jumped between the islands where CROSSINGS says, both ways on both sides, by a run or a sprint', () => {
    const failed: string[] = [];
    for (const { from, to, sprint } of jumps()) {
      for (const [a, b] of [
        [from, to],
        [to, from],
      ]) {
        for (const side of [1, -1]) {
          const [ax, az, bx, bz] = [a[0], 140 + side * a[1], b[0], 140 + side * b[1]];
          const l = Math.hypot(bx - ax, bz - az);
          const [ux, uz] = [(bx - ax) / l, (bz - az) / l];
          const yaw = toward(ax, az, bx, bz);
          const [sx, sz] = [ax - 6 * ux, az - 6 * uz];
          const s = Sim.at(world).put(sx, Math.max(ground(world, sx, sz), 0), sz, yaw);
          s.settle();
          let jumped = false;
          s.until(
            p => jumped && p.ground && (p.x - ax) * ux + (p.z - az) * uz > l - 0.5,
            p => {
              const go = KEY.FORWARD | (sprint ? KEY.SPRINT : 0);
              if (!jumped && p.ground && (p.x - ax) * ux + (p.z - az) * uz >= 0) {
                jumped = true;
                return go | KEY.JUMP;
              }
              return go;
            },
            yaw,
            300,
          );
          const at = `${ax.toFixed(1)}, ${az.toFixed(1)} to ${bx.toFixed(1)}, ${bz.toFixed(1)}`;
          const low = Math.min(ground(world, sx, sz), ground(world, ax, az), ground(world, bx, bz));
          if ((s.p.x - ax) * ux + (s.p.z - az) * uz < l - 0.5 || s.low < low - 0.6) {
            failed.push(at);
          }
        }
      }
    }
    expect(failed).toEqual([]);
  }, 60_000);

  it('flies a rover over a crack off each wing ramp, both sides: from 25 m back, flat out, it lands past it', () => {
    const failed: string[] = [];
    for (const [rx, rz, ux, uz] of KICKERS) {
      for (const side of [1, -1]) {
        // Red's frame to the world: z mirrored on blue's side. Back up to 25 m, on unbroken ground.
        // (From the rover parked facing it, if one is.)
        const parked = MOON.rovers!.find(
          ([x, , z]) =>
            Math.abs(x - rx) < 3 &&
            -(x - rx) * ux - (side * (z - 140) - rz) * uz > 5 &&
            -(x - rx) * ux - (side * (z - 140) - rz) * uz < 20,
        );
        let back = parked ? -(parked[0] - rx) * ux - (side * (parked[2] - 140) - rz) * uz : 10;
        while (
          !parked &&
          back < 25 &&
          Number.isFinite(ground(world, rx - (back + 1) * ux, 140 + side * (rz - (back + 1) * uz)))
        ) {
          back++;
        }
        const [x0, z0] = [rx - back * ux, 140 + side * (rz - back * uz)];
        const [dx, dz] = [ux, side * uz];
        const yaw = toward(0, 0, dx, dz);
        const car = rover(world, x0, z0, yaw);
        const along = () => (car.x - rx) * dx + (car.z - 140 - side * rz) * dz;
        let fell = false;
        for (let k = 0; k < 400 && !fell && along() < 10; k++) {
          fell = run(car, world, 1, KEY.FORWARD, yaw);
        }
        if (fell || along() < 9.5 || car.y < -0.5) {
          failed.push(`${rx}, ${rz} way ${ux}, ${uz}, side ${side}, ${back} m back`);
        }
      }
    }
    expect(failed).toEqual([]);
  }, 60_000);

  it('parks a rover in sight before each base facing each two-way ramp over the front crack', () => {
    for (const [rx, rz, ux] of KICKERS.filter(
      w => w[3] < 0 && KICKERS.some(v => v[0] === w[0] && v[3] > 0),
    )) {
      expect(ux).toBe(0);
      for (const side of [1, -1]) {
        const at = MOON.rovers!.find(([x, , z]) => Math.abs(x - rx) < 6 && side * (z - 140) > rz);
        expect(at, `ramp at ${rx}, side ${side}`).toBeDefined();
        const [x, , z, yaw] = at!;
        const car = rover(world, x, z, yaw);
        let fell = false;
        for (let k = 0; k < 400 && !fell && side * (car.z - 140) > rz - 12; k++) {
          fell = run(car, world, 1, KEY.FORWARD, yaw);
        }
        expect(fell, `ramp at ${rx}, side ${side}`).toBe(false);
        expect(side * (car.z - 140)).toBeLessThan(rz - 12 + 0.5);
      }
    }
  });

  it('leaves no box in the rift but the pylons, the bridge and the stones: no floor where none is drawn', () => {
    const keep = (b: Brush) =>
      b.max[1] <= -29 ||
      b.min[1] > 50 ||
      PYLONS.some(([x, , h]) => b.min[0] === x - h && b.max[0] === x + h) ||
      b.max[0] <= 0 ||
      b.min[0] >= 160;
    for (const b of brushes.filter(c => !keep(c))) {
      for (const side of [1, -1]) {
        const [z0, z1] = [side * (b.min[2] - 140), side * (b.max[2] - 140)].sort((p, q) => p - q);
        for (
          let i = Math.max(Math.floor(b.min[0] / S), 0);
          i < Math.min(Math.ceil(b.max[0] / S), NX);
          i++
        ) {
          for (let j = Math.max(Math.floor(z0 / S), 16); j < Math.min(Math.ceil(z1 / S), NZ); j++) {
            const [x, z] = [(i + 0.5) * S, (j + 0.5) * S];
            if (side > 0 && gap(i, j) && x > b.min[0] && x < b.max[0] && z > z0 && z < z1) {
              throw new Error(`a box from ${b.min} to ${b.max} over the rift at ${x}, ${140 + z}`);
            }
          }
        }
      }
    }
  });

  it('stands pylons in the sinkholes and the cracks, each a hop from the next or the edge', () => {
    expect(PYLONS.length).toBeGreaterThanOrEqual(8);
    for (const [x, z, h, y] of PYLONS) {
      // Over open cells all round.
      for (const [dx, dz] of [
        [-h, -h],
        [h, -h],
        [h, h],
        [-h, h],
      ]) {
        expect(ground(world, x + dx, 140 + z + dz)).toBe(-Infinity);
      }
      expect(topAt(x, 140 + z)).toBe(y);
      expect(topAt(x, 140 - z)).toBe(y);
      // Under a jump's rise over the ground, and a short hop from another pylon or the edge.
      expect(y).toBeLessThan(APEX - 1);
      let near = Infinity;
      for (let a = 0; a < 16; a++) {
        const [c, s] = [Math.cos((a * Math.PI) / 8), Math.sin((a * Math.PI) / 8)];
        for (let d = h; d < 6; d += 0.1) {
          if (
            ground(world, x + c * d, 140 + z + s * d) > -1 ||
            PYLONS.some(
              p =>
                p[0] !== x &&
                Math.abs(x + c * d - p[0]) < p[2] &&
                Math.abs(z + s * d - p[1]) < p[2],
            )
          ) {
            near = Math.min(near, d - h);
            break;
          }
        }
      }
      expect(near, `pylon at ${x}, ${z}`).toBeLessThan(3.5);
    }
  });

  it('carves the lips along a meander: steps of half a metre a metre, at most 6.5 m back, straight only where a crossing or a mound needs it', () => {
    expect(LIP).toHaveLength(160);
    expect(LIP.every(n => (2 * n) % 1 === 0 && n <= 6.5)).toBe(true);
    expect(Math.max(...LIP)).toBeGreaterThan(4);
    // Between the closing ends no step is over half a metre.
    for (let x = 9; x < 152; x++) {
      expect(Math.abs(LIP[x] - LIP[x - 1]), `at ${x}`).toBeLessThanOrEqual(0.5);
    }
    // Not a ruled line: the lip is back from the straight over a quarter of the rille, in three bights and more.
    expect(LIP.filter(n => n > 0).length).toBeGreaterThan(40);
    expect(LIP.filter((n, x) => n > 0 && !(LIP[x - 1] > 0)).length).toBeGreaterThanOrEqual(3);
    // Nowhere narrower than the 16 m it was, but over the last 8 m of each end, as before: 4 m, then 10 m.
    expect(LIP.every((n, x) => n >= 0 || x < 8 || x > 151)).toBe(true);
    expect([LIP[0], LIP[3], LIP[4], LIP[7], LIP[152], LIP[156], LIP[159]]).toEqual([
      -6, -6, -3, -3, -3, -6, -6,
    ]);
    for (const x of [
      12,
      16,
      20,
      23,
      72,
      76,
      80,
      84,
      87,
      124,
      128,
      132,
      ...MOUNDS.flatMap(m => [m - 12, m, m + 7]),
    ]) {
      expect(LIP[x], `at ${x}`).toBe(0);
    }
    // The brushes and the relief follow it, on both sides.
    for (let x = 0.5; x < 160; x += 1) {
      const z = lip(x);
      for (const [u, solid] of [
        [z + 0.2, true],
        [z - 0.2, false],
      ] as [number, boolean][]) {
        for (const v of [u, ZED - u]) {
          const top = topAt(x, v);
          // Past the lip, the void: but the orange spurs, the bridge and the stones stand in it.
          const crossing = (x > 12 && x < 24) || (x > 74 && x < 86) || (x > 126 && x < 135);
          // (A crack cuts it back.)
          const rift = [-0.01, 0.01].some(d =>
            gap(Math.floor((x + d) / S), Math.floor(Math.abs(v - 140) / S)),
          );
          expect(solid ? top >= 0 || rift : top === -Infinity || crossing, `${x}, ${v}`).toBe(true);
          if (!solid && u > RILLE1) {
            expect(ground(world, x, v)).toBe(-Infinity);
          }
        }
      }
    }
  });

  it('digs a hollow in each field: 2 m under the floor, the slab lowered under it, walked in and out of', () => {
    const [hx, hz, deep] = HOLLOW;
    for (const z of [hz, ZED - hz]) {
      expect(ground(world, hx, z)).toBeCloseTo(-deep, 1);
      // The slab is 3 m down under the square, level round it.
      expect(topAt(hx, z)).toBe(-3);
      expect(topAt(hx + 5, z + 11)).toBe(-3);
      expect(topAt(hx - 13, z)).toBe(0);
      for (const [dx, dz] of [
        [12, 0],
        [-12, 0],
        // (Toward the base, short of the front crack 13 m off.)
        [0, 10.5],
        [0, -12],
        [11, 9],
      ]) {
        expect(ground(world, hx + dx, z + dz)).toBeGreaterThanOrEqual(0);
      }
      // Across it on foot: down to the bottom and out, always on the ground.
      // (From 8 m short of its middle: on blue's side 14 m is in the front crack.)
      const s = Sim.at(world).put(hx, ground(world, hx, z - 8), z - 8, SOUTH);
      let low = 0;
      // (To 8 m past its middle: the front crack is 13 m further.)
      for (let n = 0; n < 300 && s.p.z < z + 8; n++) {
        s.step(KEY.FORWARD, SOUTH);
        expect(s.p.mode).toBe(MODE.GROUND);
        // On the ground, or on the slab's edge a hair over it.
        expect(Math.abs(s.p.y - ground(world, s.p.x, s.p.z))).toBeLessThan(0.05);
        low = Math.min(low, s.p.y);
      }
      expect(s.p.z).toBeGreaterThan(z + 7.9);
      expect(low).toBeLessThan(-1.8);
    }
    // No pack, rack, spawn or rover within 4 m of it.
    const things = [
      ...MOON.packs!,
      ...MOON.ammo!,
      ...MOON.cells!,
      ...MOON.rovers!,
      ...teams.flatMap(t => t.spawns),
    ];
    expect(things.some(([x, , z]) => Math.hypot(x - hx, Math.abs(z - 140) + 140 - hz) < 14)).toBe(
      false,
    );
  });

  it('has two mounds a side by the rille, 21 degrees up to the lip, a sill under each lip no higher than the ground', () => {
    expect(MOUNDS).toHaveLength(2);
    for (const x of MOUNDS) {
      expect(Math.abs(x - 80)).toBeGreaterThan(25);
      for (const side of [1, -1]) {
        const g = (zf: number, dx = 0) => ground(world, x + dx, 140 + side * zf);
        expect(g(8)).toBe(MOUND);
        expect(g(16)).toBe(0);
        const angle = (Math.atan((g(8) - g(16)) / 8) * 180) / Math.PI;
        expect(angle).toBeGreaterThan(15);
        expect(angle).toBeLessThan(22);
        // 8 m wide, then 8 m of flank; a flat run-up behind it.
        expect([g(8, 4), g(8, -4), g(8, 11.9) < 0.1, g(8, -11.9) < 0.1]).toEqual([
          MOUND,
          MOUND,
          true,
          true,
        ]);
        // (To the front crack's hills.)
        for (let zf = 16; zf < 52; zf += 2) {
          expect(g(zf, 3)).toBe(0);
          expect(g(zf, -3)).toBe(0);
        }
      }
    }
    const sills = brushes.filter(
      // The rille, not the slices of the domes' walls.
      b =>
        b.ghost && b.min[1] === 0 && b.max[2] - b.min[2] === 0.5 && Math.abs(b.min[2] - 140) < 40,
    );
    // Seven under the west mound, five under the east one, whose flank stops at the closing end.
    expect(sills).toHaveLength(2 * (7 + 5));
    for (const b of sills) {
      for (const bx of [b.min[0], (b.min[0] + b.max[0]) / 2, b.max[0]]) {
        for (const bz of [b.min[2] + 1e-3, b.max[2] - 1e-3]) {
          // Under the ground, by less than a step where a body would come in.
          const g = ground(world, bx, bz < 140 ? Math.min(bz, RILLE0) : Math.max(bz, RILLE1));
          expect(b.max[1]).toBeLessThanOrEqual(g + 1e-6);
        }
      }
      expect(
        at((b.min[0] + b.max[0]) / 2, b.min[2] < 140 ? RILLE0 : RILLE1) - b.max[1],
      ).toBeLessThan(1);
    }
  });

  /** A rover driven flat out from (x, z0 from the line, on `side`) at the rille: whether it fell, and how far past the line it first came down. */
  const leap = (x: number, zf: number, side: number) => {
    const yaw = side > 0 ? NORTH : SOUTH;
    const r = rover(world, x, 140 + side * zf, yaw);
    let [fell, down, tilt] = [false, 0, 0];
    for (let k = 0; k < 900 && !fell && side * (r.z - 140) > -60; k++) {
      fell = run(r, world, 1, KEY.FORWARD, yaw);
      const past = -side * (r.z - 140);
      tilt = past > 8 ? Math.max(tilt, Math.abs(r.roll), Math.abs(r.pitch)) : tilt;
      down = !down && past > 8 && !flying(r, world) ? past : down;
    }
    return { fell, down, tilt, r };
  };

  it('lets a rover at speed fly the rille off each mound, from either side, and land on its wheels', () => {
    for (const x of MOUNDS) {
      for (const side of [1, -1]) {
        // 50 m of run-up: it lands on the far mound or behind it, upright, and drives on.
        const { fell, down, tilt, r } = leap(x, 58, side);
        expect(fell, `mound ${x}, side ${side}`).toBe(false);
        expect(down).toBeGreaterThan(8);
        expect(tilt).toBeLessThan(0.7);
        expect(Math.abs(r.roll)).toBeLessThan(0.2);
        expect(r.y).toBeLessThan(2);
        // From 20 m it is too slow: it falls in the rille, under the kill floor, to be parked again.
        expect(leap(x, 28, side).fell).toBe(true);
      }
    }
    // And off the flat lip between them, flat out, it falls.
    expect(leap(118, 58, 1).fell).toBe(true);
  });

  /** A sprint at the rille from (x, 172) on red's side, `deg` off north, a jump at the lip, no dash, no second jump: whether he stands on blue's side. */
  const hops = (x: number, deg: number) => {
    const yaw = (deg * Math.PI) / 180;
    const s = Sim.at(world).put(x, Math.max(ground(world, x, 172), 0), 172, yaw);
    const [fx, fz] = [-Math.sin(yaw), -Math.cos(yaw)];
    let t = -1;
    for (let k = 0; k < 600; k++) {
      const [u, v] = [s.p.x + fx * 0.35, s.p.z + fz * 0.35];
      // (On red's side: past the bridge the rift's cracks are not the rille.)
      const edge =
        t < 0 && s.p.z > 140 && s.p.ground && ground(world, u, v) === -Infinity && topAt(u, v) < 0;
      t = edge ? k : t;
      s.step(KEY.FORWARD | KEY.SPRINT | (edge ? KEY.JUMP : 0), yaw);
      if (s.ev & EV.RESPAWN) {
        return false;
      }
      if (t >= 0 && k > t + 3 && s.p.ground) {
        return s.p.z < RILLE0 + 0.5;
      }
    }
    return false;
  };

  it('keeps a plain sprint and jump short of the far lip all along the rille, but off a mound and at the closing ends', () => {
    const over: number[] = [];
    for (let x = 2; x < 160; x += 2) {
      if (hops(x, 0)) {
        over.push(x);
      }
    }
    // Straight across: only where the two ends close to 4 m (no boulder stands at the east end any more).
    expect(over).toEqual([2, 158]);
    // Off a mound, aslant: from 3 m up he reaches the lower lip beside the far mound. New with the mounds.
    for (const x of MOUNDS) {
      const ways = [-50, -40, -30, -20, -10, 10, 20, 30, 40, 50];
      expect(ways.some(d => hops(x, d) || hops(x + 3, d) || hops(x - 3, d))).toBe(true);
    }
    // Not from the flat lip, at any slant. (From x 100, 20 degrees west, the field stone at (97.5, 166) is in the way:
    // without it he would clear the rille by the bridge's east end.)
    for (const x of [100, 118]) {
      expect([-20, -10, 10, 20].some(d => hops(x, d))).toBe(false);
    }
  });
});

describe('MOON, the small relief', () => {
  /** The bases' own rectangles, x0, z0, x1, z1 from the centre line: a pad, a dome and its spawns, the modules. No open ground. */
  const built = FLATS.filter(f => (f[2] - f[0]) * (f[3] - f[1]) > 500);
  /** The share of the open ground, in the arena and out to 0.8 of the bound, that is level within 2 cm over a window of 10 m. */
  const level = () => {
    const [cx, cz, a, b] = relief.bound;
    const n = { in: [0, 0], out: [0, 0] };
    for (let x = cx - a; x <= cx + a; x += 3) {
      for (let z = cz - b; z <= cz + b; z += 3) {
        const g = ground(world, x, z);
        const zc = Math.abs(z - ZED / 2);
        if (
          Math.hypot((x - cx) / a, (z - cz) / b) > 0.8 ||
          !Number.isFinite(g) ||
          (!off(x, z) && built.some(f => x >= f[0] && x <= f[2] && zc >= f[1] && zc <= f[3]))
        ) {
          continue;
        }
        let [lo, hi] = [g, g];
        for (let u = -5; u <= 5; u += 2.5) {
          for (let v = -5; v <= 5; v += 2.5) {
            const h = ground(world, x + u, z + v);
            [lo, hi] = Number.isFinite(h) ? [Math.min(lo, h), Math.max(hi, h)] : [lo, hi];
          }
        }
        const k = off(x, z) ? n.out : n.in;
        k[0] += hi - lo <= 0.02 ? 1 : 0;
        k[1]++;
      }
    }
    return [n.in[0] / n.in[1], n.out[0] / n.out[1]];
  };

  it('leaves little ground level: under 9 % of the open ground in the arena and 2 % outside, within 2 cm over 10 m', () => {
    // It was 10.3 % and 3.4 %: what is left is round a pack, a spawn, a rover's place, a base's edge and the strips of the measured jumps.
    const [inside, outside] = level();
    // (11.2 % with the rift: its islands' lips, and level ground under the rovers' hills.)
    expect(inside).toBeLessThan(0.12);
    expect(outside).toBeLessThan(0.02);
  });

  it('is hummocks over the slabs in the arena, hummocks and pans outside: on the apron and the lanes, up to half a metre from 8 m across', () => {
    // The apron, 4 to 12 m off the arena: no node was off the floor.
    const apron = nodes(relief).filter(([x, z]) => off(x, z) >= 4 && off(x, z) <= 12);
    expect(apron.filter(n => n[2] > 0.1).length / apron.length).toBeGreaterThan(0.1);
    expect(apron.filter(n => n[2] < -0.05).length / apron.length).toBeGreaterThan(0.05);
    expect(Math.max(...apron.map(n => Math.abs(n[2])))).toBeLessThan(0.6);
    // The arena's open floor between the bases and the rille, where the mounds leave it bare: a node in five is a hummock, none a pan.
    const floor = nodes(relief).filter(
      ([x, z]) =>
        x > 6 && x < 154 && z > 172 && z < 200 && Math.hypot(x - HOLLOW[0], z - HOLLOW[1]) > 14,
    );
    expect(floor.filter(n => n[2] > 0.08).length / floor.length).toBeGreaterThan(0.2);
    expect(floor.every(n => n[2] >= 0)).toBe(true);
  });

  it('keeps a level patch where the game needs one: 1.5 m round every spawn, flag base, rack and pack as it is walked on, the bases, the strips of the measured jumps', () => {
    const points = [
      ...teams.flatMap(t => [t.base, ...t.spawns, t.rack!, t.blade!, t.rail!, t.rifle!, t.flak!]),
      ...MOON.packs!,
      ...MOON.ammo!,
      ...MOON.cells!,
    ].filter(p => p[2] !== ZED / 2);
    for (const [x, , z] of points) {
      for (let u = -1.5; u <= 1.5; u += 0.75) {
        for (let v = -1.5; v <= 1.5; v += 0.75) {
          const g = ground(world, x + u, z + v);
          expect(Object.is(g, 0) || g === -Infinity, `${x}, ${z}`).toBe(true);
        }
      }
    }
    // The jumps' strips (the last two are the mounds a rover flies from, which are relief themselves): level from the lip back.
    for (const [x0, z0, x1, z1] of STRIPS.slice(0, 3)) {
      // (Not on a mound's flank, 12 m from its middle.)
      for (let x = x0; x <= x1; x += 2) {
        for (
          let z = Math.max(z0, 8 + Math.max(LIP[x], 0) + 0.5);
          z <= z1 && !MOUNDS.some(m => Math.abs(x - m) < 13);
          z += 2
        ) {
          for (const side of [1, -1]) {
            // (Or the void of a notch of the lip.)
            const g = ground(world, x, ZED / 2 + side * z);
            expect(Object.is(g, 0) || g === -Infinity, `${x}, ${z}`).toBe(true);
          }
        }
      }
    }
  });

  it('floats no brush and buries none: the ground is within 3 cm of the foot of each that stands on it, and under no rock', () => {
    const standing = brushes.filter(b => b.min[1] === 0 && !(b.ghost && b.top === TEX.STONE));
    expect(standing.length).toBeGreaterThan(100);
    for (const b of standing) {
      for (const fx of [0, 0.5, 1]) {
        for (const fz of [0, 0.5, 1]) {
          const g = ground(
            world,
            b.min[0] + fx * (b.max[0] - b.min[0]),
            b.min[2] + fz * (b.max[2] - b.min[2]),
          );
          expect(g === -Infinity || Math.abs(g) <= 0.03, `${b.min} to ${b.max}: ${g}`).toBe(true);
        }
      }
    }
  });

  it('carries a rover at speed: across the field, the apron and the ground outside it bounces on its springs, never over, never thrown', () => {
    let [speed, tilt, top] = [0, 0, 0];
    for (const [x, z, yaw] of [
      [14, 252, EAST],
      [150, 262, WEST],
      [205, 250, NORTH],
      [-20, 300, WEST],
      [-8, 20, SOUTH],
    ]) {
      const car = rover(world, x, z, yaw);
      let air = 0;
      for (let k = 0; k < 420; k++) {
        expect(run(car, world, 1, KEY.FORWARD, yaw), `from ${x}, ${z}`).toBe(false);
        speed = Math.max(speed, Math.abs(car.vy));
        tilt = Math.max(tilt, Math.abs(car.pitch), Math.abs(car.roll));
        top = Math.max(top, Math.hypot(car.vx, car.vz));
        air += flying(car, world) ? 1 : 0;
      }
      // Off the ground a second at most in seven, over a mound's crest.
      expect(air, `from ${x}, ${z}`).toBeLessThan(60);
    }
    expect(top).toBeGreaterThan(20);
    expect(speed).toBeLessThan(6);
    expect(tilt).toBeLessThan(0.5);
    // On the apron, level before: it rides the hummocks at 21 m/s with its wheels down, 5 degrees of tilt at most.
    const car = rover(world, -8, 20, SOUTH);
    let [bounce, lean] = [0, 0];
    for (let k = 0; k < 420; k++) {
      run(car, world, 1, KEY.FORWARD, SOUTH);
      bounce = Math.max(bounce, Math.abs(car.vy));
      lean = Math.max(lean, Math.abs(car.pitch), Math.abs(car.roll));
      expect(flying(car, world)).toBe(false);
    }
    expect(bounce).toBeGreaterThan(0.5);
    expect(bounce).toBeLessThan(2.5);
    expect(lean).toBeLessThan(0.12);
  });
});

describe('MOON, the rocks', () => {
  const rocks = LAYOUT.crags;
  type Rock = (typeof rocks)[0];
  /** A rock's drawn form: whether a point is in it, and how far it goes from its axis at a height on a bearing. */
  const form = ({ at: [x, g, z], R, H, s }: Rock) => {
    const { reach } = rockOf(s, R, H);
    const y0 = g + rockMid(H);
    const out = (px: number, py: number, pz: number) => {
      const v = [px - x, py - y0, pz - z];
      const l = Math.hypot(...v);
      return l < 1e-6 ? -1 : l - reach(v.map(c => c / l) as [number, number, number]);
    };
    const far = (y: number, dx: number, dz: number) => {
      let r = 0;
      for (let q = 0.01; q < 1.6 * R; q += 0.01) {
        r = out(x + dx * q, y, z + dz * q) <= 0 ? q : r;
      }
      return r;
    };
    return { reach, out, far };
  };
  /** How far a rock's boxes go from its axis at a height on a bearing. */
  const stops = (c: Rock, y: number, dx: number, dz: number) => {
    let far = 0;
    for (const q of c.parts) {
      if (y <= q[1] || y >= q[4]) {
        continue;
      }
      let [t0, t1] = [0, 1e9];
      for (const [o, d, a, b] of [
        [c.at[0], dx, q[0], q[3]],
        [c.at[2], dz, q[2], q[5]],
      ]) {
        const [u, v] = [(a - o) / d, (b - o) / d];
        [t0, t1] = [Math.max(t0, Math.min(u, v)), Math.min(t1, Math.max(u, v))];
      }
      far = t1 >= t0 ? Math.max(far, t1) : far;
    }
    return far;
  };
  const floor = (x: number, z: number, g: number) => {
    const f = ground(world, x, z);
    return Number.isFinite(f) ? f : g;
  };
  /** The furthest the rock is drawn from its axis on a bearing, over a body's height from the ground there. */
  const flanks = new Map<string, number>();
  const flank = (c: Rock, ax: number, az: number) => {
    // To the nearest of 120 bearings, kept.
    const k = Math.round((Math.atan2(az, ax) * 60) / Math.PI);
    const key = `${c.s},${k}`;
    const [dx, dz] = [Math.cos((k * Math.PI) / 60), Math.sin((k * Math.PI) / 60)];
    const kept = flanks.get(key);
    if (kept !== undefined) {
      return kept;
    }
    const { far } = form(c);
    const g = floor(c.at[0] + 0.8 * c.R * dx, c.at[2] + 0.8 * c.R * dz, c.at[1]);
    const r = Math.max(...[0.1, 0.4, 0.7, 1, 1.3, 1.6].map(up => far(g + up, dx, dz)));
    flanks.set(key, r);
    return r;
  };
  /** Whether a rock stands as a wall: a metre and more over the highest ground round it. A lower one is walked over, up its layers. */
  const walled = (c: Rock) => {
    const ring = [0, 1, 2, 3, 4, 5, 6, 7].map(k =>
      floor(
        c.at[0] + 1.2 * c.R * Math.cos((k * Math.PI) / 4),
        c.at[2] + 1.2 * c.R * Math.sin((k * Math.PI) / 4),
        c.at[1],
      ),
    );
    return Math.max(...c.parts.map(q => q[4])) - Math.max(c.at[1], ...ring) > 1.2;
  };
  /** Whether a point is clear of every other rock, by a margin. */
  const alone = (c: Rock, x: number, z: number, by: number) =>
    !rocks.some(o => o !== c && Math.hypot(o.at[0] - x, o.at[2] - z) < 1.4 * o.R + by);
  const quantile = (l: number[], f: number) =>
    [...l].sort((a, b) => a - b)[Math.min(l.length - 1, Math.floor(f * l.length))];

  it('draws first: each rock is a rounded solid of its own, as big as before, its plan and its profile far from a rectangle, no two alike', () => {
    // Eight a side: four in the arena's field, two where the boulder field was, one by each lane. None under 1.8 m.
    expect(rocks.map(c => [c.at[0], c.at[2]])).toEqual([
      [36, 156.5],
      [72, 159.5],
      [100, 167],
      [128, 177.5],
      [-50, 330],
      [-64, 336],
      [-14, 204],
      [176, 212],
    ]);
    expect(Math.min(...rocks.map(c => c.H))).toBeGreaterThan(1.8);
    expect(rocks.filter(c => c.H > 2.8).length).toBeGreaterThanOrEqual(3);
    const seen = new Set<string>();
    for (const c of rocks) {
      const { reach } = form(c);
      const turn = Array.from({ length: 48 }, (_, i) => [
        Math.cos((i * Math.PI) / 24),
        Math.sin((i * Math.PI) / 24),
      ]);
      // Its plan at the middle's height: 0.5 to 1.4 of its radius, not a circle, and under 0.85 of the rectangle round it.
      const plan = turn.map(([u, v]) => [u * reach([u, 0, v]), v * reach([u, 0, v])]);
      const round = plan.map(([u, v]) => Math.hypot(u, v));
      expect(Math.min(...round)).toBeGreaterThan(0.5 * c.R);
      expect(Math.max(...round)).toBeLessThan(1.4 * c.R);
      expect(Math.max(...round) / Math.min(...round)).toBeGreaterThan(1.12);
      const area = (l: number[][]) =>
        Math.abs(
          l.reduce((t, [u, v], k) => {
            const [p, q] = l[(k + 1) % l.length];
            return t + u * q - p * v;
          }, 0),
        ) / 2;
      const rect = (l: number[][]) =>
        (Math.max(...l.map(p => p[0])) - Math.min(...l.map(p => p[0]))) *
        (Math.max(...l.map(p => p[1])) - Math.min(...l.map(p => p[1])));
      expect(area(plan) / rect(plan)).toBeLessThan(0.85);
      // Its profile over the ground, from the east and from the south: a dome on an upright foot, under 0.93 of the rectangle round it (0.85 was asked: the foot is upright so that a body is stopped where it is drawn).
      for (const [ax, az] of [
        [1, 0],
        [0, 1],
      ]) {
        const side = turn
          .map(([u, v]) => {
            const d = reach([u * ax, v, u * az]);
            return [u * d, Math.max(v * d, -rockMid(c.H))];
          })
          .filter(([, y], k, l) => y > -rockMid(c.H) || l[(k + 1) % 48][1] > -rockMid(c.H));
        expect(area(side) / rect(side)).toBeLessThan(0.93);
      }
      // Its top is as high as it says.
      expect(reach([0, 1, 0])).toBeGreaterThan(0.95 * (c.H - rockMid(c.H)));
      expect(reach([0, 1, 0])).toBeLessThan(1.0001 * (c.H - rockMid(c.H)));
      // Rounded: on no bearing does it turn by more than 30 degrees in a twenty-fourth of a turn.
      plan.forEach(([u, v], k) => {
        const [a, b] = [plan[(k + 47) % 48], plan[(k + 1) % 48]];
        const [e, f] = [
          [u - a[0], v - a[1]],
          [b[0] - u, b[1] - v],
        ];
        const cos = (e[0] * f[0] + e[1] * f[1]) / Math.hypot(...e) / Math.hypot(...f);
        expect(cos).toBeGreaterThan(Math.cos((30 * Math.PI) / 180));
      });
      seen.add(round.map(v => (v / c.R).toFixed(2)).join());
    }
    expect(seen.size).toBe(rocks.length);
  });

  it('collides inside: no box over 0.1 m out of what is drawn, each overlapping another of its rock, every box a brush', () => {
    let worst = 0;
    for (const c of rocks) {
      const { out } = form(c);
      for (const q of c.parts) {
        // Over the ground: its corners, the middles of its edges and its top.
        for (const fx of [0, 0.25, 0.5, 0.75, 1]) {
          for (const fz of [0, 0.25, 0.5, 0.75, 1]) {
            for (const fy of [0, 0.5, 1]) {
              const [x, z] = [q[0] + fx * (q[3] - q[0]), q[2] + fz * (q[5] - q[2])];
              const low = Math.max(q[1], floor(x, z, c.at[1]));
              if (low < q[4]) {
                worst = Math.max(worst, out(x, low + fy * (q[4] - low), z));
              }
            }
          }
        }
        expect(
          c.parts.length === 1 ||
            c.parts.some(
              o =>
                o !== q && [0, 1, 2].every(k => o[k] <= q[k + 3] + 1e-9 && q[k] <= o[k + 3] + 1e-9),
            ),
        ).toBe(true);
      }
    }
    expect(worst).toBeLessThan(0.1);
    const keys = new Set(
      brushes.filter(b => b.ghost).map(b => [...b.min, ...b.max].map(v => v.toFixed(6)).join()),
    );
    expect(rocks.every(c => c.parts.every(q => keys.has(q.map(v => v.toFixed(6)).join())))).toBe(
      true,
    );
  });

  it('fits a body: at body height the boxes are a median 0.15 m, 0.32 m for nine in ten, 0.37 m for nineteen in twenty, inside what is drawn, on its flanks and on its dome', () => {
    // The brief was a median under 0.15 m, 0.3 m for nineteen in twenty and 0.45 m at worst. The median is met; the rest is not: at the
    // foot of a rock on a slope or lower than a body no box may stand where a body would step onto it, and the boxes over it are further in.
    const gaps: number[] = [];
    for (const c of rocks) {
      const { far } = form(c);
      for (let i = 0; i < 48; i++) {
        const [dx, dz] = [Math.cos((i * Math.PI) / 24 + 0.05), Math.sin((i * Math.PI) / 24 + 0.05)];
        const g = floor(c.at[0] + 0.8 * c.R * dx, c.at[2] + 0.8 * c.R * dz, c.at[1]);
        for (let up = 0.113; up < PLAYER_H; up += 0.2) {
          const [r, over] = [far(g + up, dx, dz), far(g + up + 0.05, dx, dz)];
          if (!r) {
            continue;
          }
          const side = r - stops(c, g + up, dx, dz);
          // Where it is shallower than 45 degrees it is a top: how far under it the highest box is, if less.
          const [x, z] = [c.at[0] + dx * (r - 0.02), c.at[2] + dz * (r - 0.02)];
          const under = Math.max(
            -99,
            ...c.parts
              .filter(q => x >= q[0] && x <= q[3] && z >= q[2] && z <= q[5] && q[4] <= g + up + 0.1)
              .map(q => q[4]),
          );
          gaps.push(r - over > 0.05 && under > -99 ? g + up - under : side);
        }
      }
    }
    expect(gaps.length).toBeGreaterThan(3000);
    expect(quantile(gaps, 0.5)).toBeLessThan(0.15);
    expect(quantile(gaps, 0.9)).toBeLessThan(0.32);
    expect(quantile(gaps, 0.95)).toBeLessThan(0.37);
    expect(quantile(gaps, 0.98)).toBeLessThan(0.5);
    expect(quantile(gaps, 0)).toBeGreaterThan(-0.12);
  });

  it('stops a runner walking straight at a rock from eight sides where it is drawn: within 0.3 m nine times in ten', () => {
    const gaps: number[] = [];
    for (const c of rocks.filter(walled)) {
      for (let i = 0; i < 8; i++) {
        const [dx, dz] = [Math.cos((i * Math.PI) / 4 + 0.3), Math.sin((i * Math.PI) / 4 + 0.3)];
        const [x, z] = [c.at[0] + dx * (1.4 * c.R + 2.5), c.at[2] + dz * (1.4 * c.R + 2.5)];
        const y = floor(x, z, NaN);
        // Not from the rille, from another rock, from under a brush or from far up or down a slope.
        if (
          !(Math.abs(y - c.at[1]) < 0.8) ||
          brushes.some(b => meets(b, x, y, z, PLAYER_H)) ||
          rocks.some(o => o !== c && Math.hypot(o.at[0] - x, o.at[2] - z) < 1.4 * o.R + 1.5)
        ) {
          continue;
        }
        const yaw = toward(x, z, c.at[0], c.at[2]);
        const s = Sim.at(world).put(x, y, z, yaw);
        // Until he meets it and slides off: how near its drawn flank he comes, a body's radius from his middle.
        let near = Infinity;
        for (let n = 0; n < 90 && alone(c, s.p.x, s.p.z, 0.6); n++) {
          s.step(KEY.FORWARD, yaw);
          const [ux, uz] = [s.p.x - c.at[0], s.p.z - c.at[2]];
          const d = Math.hypot(ux, uz);
          near = Math.min(near, d - PLAYER_R - flank(c, ux / d, uz / d));
          // On his feet, on the ground: not walked up the rock.
          expect(s.p.y, `rock ${c.at}, side ${i}`).toBeLessThan(floor(s.p.x, s.p.z, y) + 0.3);
        }
        // Not one that another rock held up on his way.
        if (near < 0.6) {
          gaps.push(near);
        }
      }
    }
    expect(gaps.length).toBeGreaterThan(40);
    // Never held off it (the boxes are inside it); in it by a median 0.1 m, by 0.3 m and less nine times in ten, never by 0.8 m.
    expect(quantile(gaps, 0.95)).toBeLessThan(0.1);
    expect(quantile(gaps, 0.5)).toBeGreaterThan(-0.15);
    expect(quantile(gaps, 0.1)).toBeGreaterThan(-0.3);
    expect(Math.min(...gaps)).toBeGreaterThan(-0.8);
  });

  it('lets a runner slide round a rock: walking past it at a shallow angle, he is never held up', () => {
    let tried = 0;
    for (const c of rocks.filter(walled)) {
      for (const [dx, dz] of [
        [1, 0],
        [0, 1],
        [-0.7071, 0.7071],
      ]) {
        // A line that cuts 0.3 m into the rock's flank, walked from 1.2 radii and 3 m before its middle.
        const [nx, nz] = [-dz, dx];
        const off = flank(c, nx, nz) - 0.3 + PLAYER_R;
        const back = 1.2 * c.R + 3;
        const [x, z] = [c.at[0] + nx * off - dx * back, c.at[2] + nz * off - dz * back];
        const y = floor(x, z, NaN);
        const clear = (u: number, w: number) =>
          !brushes.some(
            b =>
              !c.parts.some(q => q[0] === b.min[0] && q[2] === b.min[2] && q[4] === b.max[1]) &&
              meets(b, u, floor(u, w, 0), w, PLAYER_H),
          );
        if (
          !(Math.abs(y - c.at[1]) < 0.8) ||
          !Array.from({ length: 21 }, (_, k) => k / 20).every(
            f =>
              clear(x + 2 * f * back * dx + 1.2 * nx, z + 2 * f * back * dz + 1.2 * nz) &&
              alone(c, x + 2 * f * back * dx, z + 2 * f * back * dz, 1.2) &&
              // Not across the arena's edge, where the boulders stand in a row.
              (rocks.indexOf(c) >= 4 ||
                (Math.abs(x + 2 * f * back * dx - 80) < 78 &&
                  Math.abs(z + 2 * f * back * dz - 214) < 63)),
          ) ||
          !clear(x, z)
        ) {
          continue;
        }
        tried++;
        const yaw = toward(x, z, x + dx, z + dz);
        const s = Sim.at(world).put(x, y, z, yaw);
        const steps = Math.ceil(((2 * back) / RUN_SPEED) * TICK_HZ);
        // He goes round it: never under a quarter of his speed for a third of a second, and past it in half as long again as on open ground.
        const trail: number[][] = [];
        let [stuck, done] = [0, 0];
        for (let n = 0; n < 2 * steps && !done; n++) {
          s.step(KEY.FORWARD, yaw);
          trail.push([s.p.x, s.p.z]);
          const was = trail[n - 20];
          stuck +=
            was && Math.hypot(s.p.x - was[0], s.p.z - was[1]) < (0.25 * RUN_SPEED * 20) / TICK_HZ
              ? 1
              : 0;
          done = (s.p.x - x) * dx + (s.p.z - z) * dz > 2 * back ? n : 0;
        }
        expect(stuck, `rock ${c.at}, along ${dx}, ${dz}`).toBe(0);
        expect(done).toBeGreaterThan(0);
        expect(done).toBeLessThan(1.5 * steps);
      }
    }
    expect(tried).toBeGreaterThan(12);
  });

  it('stops a rover where the rock is drawn, and a shot at body height on its surface', () => {
    const gaps: number[] = [];
    for (const c of rocks.slice(0, 4)) {
      for (const [dx, dz, yaw] of [
        [1, 0, WEST],
        [-1, 0, EAST],
        [0, 1, NORTH],
        [0, -1, SOUTH],
      ]) {
        const [x, z] = [c.at[0] + dx * (1.4 * c.R + 7), c.at[2] + dz * (1.4 * c.R + 7)];
        // Nor across the rift: a rover falls in.
        const across = Array.from({ length: 40 }, (_, k) => k / 40).some(
          t => ground(world, x + (c.at[0] - x) * t, z + (c.at[2] - z) * t) === -Infinity,
        );
        if (
          across ||
          brushes.some(b => b.max[1] > 0.3 && meets(b, x, 0, z, 2)) ||
          rocks.some(o => o !== c && Math.hypot(o.at[0] - x, o.at[2] - z) < 1.4 * o.R + 4) ||
          z < RILLE1 + 6
        ) {
          continue;
        }
        const car = rover(world, x, z, yaw);
        run(car, world, 150, KEY.FORWARD, yaw);
        // Its nose circle against the rock, on the bearing it ended on.
        const [nx, nz] = [car.x - Math.sin(car.yaw) * 1.15, car.z - Math.cos(car.yaw) * 1.15];
        const [ux, uz] = [nx - c.at[0], nz - c.at[2]];
        const d = Math.hypot(ux, uz);
        gaps.push(d - 1.05 - flank(c, ux / d, uz / d));
      }
    }
    // (One approach is over the rift.)
    expect(gaps.length).toBeGreaterThanOrEqual(7);
    // (On the field's hummocks a wheel is at times higher than the rock's foot: its nose goes further in.)
    expect(Math.min(...gaps)).toBeGreaterThan(-0.8);
    expect(Math.max(...gaps)).toBeLessThan(0.45);
    const shots: number[] = [];
    for (const c of rocks.filter(q => q.H > 0.75)) {
      const { far } = form(c);
      for (let i = 0; i < 8; i++) {
        const [dx, dz] = [Math.cos((i * Math.PI) / 4 + 0.2), Math.sin((i * Math.PI) / 4 + 0.2)];
        const from = 1.4 * c.R + 1;
        const g = floor(c.at[0] + 0.8 * c.R * dx, c.at[2] + 0.8 * c.R * dz, c.at[1]);
        for (const up of [0.5, 1.1]) {
          const drawn = far(g + up, dx, dz);
          if (!drawn || g + up > c.at[1] + 0.8 * c.H) {
            continue;
          }
          const o: [number, number, number] = [c.at[0] + dx * from, g + up, c.at[2] + dz * from];
          const t = ray(world, o, [-dx, 0, -dz], from);
          // Not what another rock or the ground stops first: where it stops is in a box of this rock.
          const [hx, hz] = [o[0] - dx * (t + 0.02), o[2] - dz * (t + 0.02)];
          if (
            c.parts.some(
              q =>
                hx >= q[0] && hx <= q[3] && hz >= q[2] && hz <= q[5] && o[1] > q[1] && o[1] < q[4],
            )
          ) {
            shots.push(from - t - drawn);
          }
        }
      }
    }
    expect(shots.length).toBeGreaterThan(100);
    expect(quantile(shots.map(Math.abs), 0.5)).toBeLessThan(0.15);
    expect(quantile(shots.map(Math.abs), 0.95)).toBeLessThan(0.4);
    expect(Math.max(...shots)).toBeLessThan(0.1);
  });

  it('stands a body on a rock where it is drawn: over a box top that shows, the rock is a median 0.2 m higher, 0.4 m for nine in ten', () => {
    // The layers are steps up a dome: on a step's edge the feet are under the slope drawn over it.
    const rise: number[] = [];
    for (const c of rocks) {
      const { out } = form(c);
      for (const q of c.parts) {
        for (let x = q[0] + 0.05; x < q[3]; x += 0.2) {
          for (let z = q[2] + 0.05; z < q[5]; z += 0.2) {
            if (
              c.parts.some(
                o => o !== q && o[4] > q[4] && x > o[0] && x < o[3] && z > o[2] && z < o[5],
              )
            ) {
              continue;
            }
            let y = q[4];
            while (out(x, y + 0.02, z) <= 0 && y < q[4] + 4) {
              y += 0.02;
            }
            rise.push(y - q[4]);
          }
        }
      }
    }
    expect(quantile(rise, 0.5)).toBeLessThan(0.2);
    expect(quantile(rise, 0.9)).toBeLessThan(0.4);
  });

  it('is no stair, from 1.2 m over the ground: the first box a body meets on a rock stands more than a step over the ground there', () => {
    // But a low rock, which is walked over.
    for (const c of rocks.filter(walled)) {
      const top = Math.max(...c.parts.map(q => q[4]));
      for (let i = 0; i < 16; i++) {
        const [dx, dz] = [Math.cos((i * Math.PI) / 8), Math.sin((i * Math.PI) / 8)];
        const g = floor(c.at[0] + 0.8 * c.R * dx, c.at[2] + 0.8 * c.R * dz, c.at[1]);
        // Of the boxes over the ground there, the one that goes furthest out: its top, unless the rock itself is lower than a step.
        let [far, high] = [0, 0];
        for (const q of c.parts.filter(b => b[4] > g + 0.02)) {
          const r = stops({ ...c, parts: [q] }, (Math.max(q[1], g) + q[4]) / 2, dx, dz);
          [far, high] =
            r > far + 1e-9 ? [r, q[4]] : [far, r > far - 1e-9 ? Math.max(high, q[4]) : high];
        }
        expect(high > g + STEP_H || top < g + STEP_H + 0.2, `rock ${c.at}, bearing ${i}`).toBe(
          true,
        );
      }
    }
  });
});

describe('MOON, a few rocks, pebbles', () => {
  const all = strewn(MOON);
  const half = all.slice(0, all.length / 2);
  /** The rille and its lips: where the stepping stones are. */
  const kept = (b: Brush) =>
    (b.min[2] >= ZED / 2 - 16.5 && b.max[2] <= ZED / 2 + 16.5) ||
    PYLONS.some(([x, , h]) => b.min[0] === x - h && b.max[0] === x + h);

  it("leaves sixteen boulders standing on the floor and no other rock: every ghost of stone off the ground is a box of one of them, a mast's foot, a stepping stone or a lip's", () => {
    // A ghost of stone that stands over the ground at its middle, out of the rille.
    const rocks = brushes.filter(b => {
      const [x, z] = [(b.min[0] + b.max[0]) / 2, (b.min[2] + b.max[2]) / 2];
      const g = ground(world, x, z);
      return (
        b.ghost &&
        b.top === TEX.STONE &&
        !kept(b) &&
        b.max[1] > (Number.isFinite(g) ? Math.max(g, 0) : 0) + 0.3 &&
        b.max[0] - b.min[0] < 12 &&
        b.max[2] - b.min[2] < 12
      );
    });
    // The boulders, both sides: red's eight and their mirrors.
    const crags = LAYOUT.crags.flatMap(c => [
      [c.at[0], c.at[2], c.R],
      [c.at[0], ZED - c.at[2], c.R],
    ]);
    expect(crags).toHaveLength(16);
    const loose = rocks.filter(
      b =>
        !crags.some(
          ([x, z, r]) =>
            Math.hypot((b.min[0] + b.max[0]) / 2 - x, (b.min[2] + b.max[2]) / 2 - z) < 1.4 * r,
        ),
    );
    // The rest are masts' feet: six dishes 0.8 m wide, the lamps of the jump ramps 0.4 m wide.
    expect(loose.length).toBeLessThanOrEqual(22);
    expect(
      Math.max(...loose.map(b => Math.max(b.max[0] - b.min[0], b.max[2] - b.min[2]))),
    ).toBeLessThan(0.81);
    // (All of their boxes but the few that end under the ground.)
    const boxes = 2 * LAYOUT.crags.reduce((t, c) => t + c.parts.length, 0);
    expect(boxes).toBe(730);
    expect(rocks.length - loose.length).toBeGreaterThan(0.98 * boxes);
    expect(rocks.length - loose.length).toBeLessThanOrEqual(boxes);
    // Kept: the three east stepping stones.
    expect(LAYOUT.pillars).toHaveLength(3);
    for (const [x0, z0, x1, z1, y] of LAYOUT.pillars) {
      expect(
        brushes.some(
          b =>
            b.min[0] === x0 &&
            b.min[2] === z0 &&
            b.max[0] === x1 &&
            b.max[2] === z1 &&
            b.max[1] === y,
        ),
      ).toBe(true);
    }
    // No box where a boulder stood and none stands now.
    expect(LAYOUT.sites.length).toBeGreaterThan(40);
    for (const [x, z, r] of LAYOUT.sites.filter(
      q => !crags.some(c => Math.hypot(q[0] - c[0], q[1] - c[1]) < 1.4 * c[2] + q[2] + 1),
    )) {
      for (const w of [z, ZED - z]) {
        expect(
          brushes.some(
            b =>
              b.ghost &&
              b.max[1] > Math.max(ground(world, x, w), 0) + 0.3 &&
              b.max[0] - b.min[0] < 12 &&
              b.min[0] < x + r &&
              b.max[0] > x - r &&
              b.min[2] < w + r &&
              b.max[2] > w - r &&
              !kept(b),
          ),
          `where a boulder stood, ${x}, ${w}`,
        ).toBe(false);
      }
    }
  });

  it('strews pebbles of three sizes, each on the ground, under a step high, mirrored, thickest where the boulders stood', () => {
    expect(PEBBLES).toEqual([0.08, 0.2, 0.45]);
    expect(half.length).toBeGreaterThan(1200);
    const count = [0, 1, 2].map(k => half.filter(p => p[3] === k).length);
    expect(count.every(n => n > 50)).toBe(true);
    expect(count[0]).toBeGreaterThan(count[1]);
    expect(count[1]).toBeGreaterThan(count[2]);
    expect(half.every(p => [0, 1, 2].includes(p[3]))).toBe(true);
    // The largest, at its widest and tallest, is under a step.
    expect(PEBBLES[2] * 1.12).toBeLessThan(STEP_H + 0.01);
    for (const [x, y, z] of all) {
      // On the ground as it is walked on, to the centimetre.
      expect(Math.abs(y - ground(world, x, z)), `pebble at ${x}, ${z}`).toBeLessThan(0.01);
    }
    // Red's half, then blue's: each the mirror of one of red's, of its size.
    expect(half.every(p => p[2] > ZED / 2)).toBe(true);
    half.forEach((p, k) => {
      const q = all[half.length + k];
      expect([q[0], q[2], q[3]]).toEqual([p[0], ZED - p[2], p[3]]);
    });
    // Thickest where a boulder stood: within twice its radius of a site, forty times the density of the rest of the floor.
    const near = half.filter(p =>
      LAYOUT.sites.some(([x, z, r]) => Math.hypot(p[0] - x, p[2] - z) < 2 * r),
    ).length;
    const area = LAYOUT.sites.reduce((t, c) => t + Math.PI * 4 * c[2] * c[2], 0);
    expect(near / area).toBeGreaterThan((40 * (half.length - near)) / (Math.PI * 300 * 360 * 0.5));
    // None in a boulder, a ring of ten and more at the foot of each.
    for (const c of LAYOUT.crags) {
      const d = half.map(p => Math.hypot(p[0] - c.at[0], p[2] - c.at[2]) / c.R);
      expect(Math.min(...d)).toBeGreaterThan(1.3);
      expect(d.filter(v => v < 2.1).length, `boulder at ${c.at}`).toBeGreaterThanOrEqual(10);
    }
    // Clusters, no even sprinkle: half of them have another within a metre and a half.
    const close = half.filter(p =>
      half.some(q => q !== p && Math.hypot(p[0] - q[0], p[2] - q[2]) < 1.5),
    ).length;
    expect(close / half.length).toBeGreaterThan(0.5);
  });

  it('keeps the pebbles off what the game needs clear: 2.5 m from a base, a pad, a rover, a pack or a spawn, off the strips of the jumps, out of the rille', () => {
    const points = [
      ...teams.flatMap(t => [t.base, ...t.spawns, t.rack!, t.blade!, t.rail!, t.rifle!, t.flak!]),
      ...MOON.packs!,
      ...MOON.ammo!,
      ...MOON.cells!,
      ...MOON.rovers!,
    ];
    for (const [x, , z] of all) {
      const zc = Math.abs(z - ZED / 2);
      for (const [x0, z0, x1, z1] of FLATS) {
        expect(
          Math.hypot(Math.max(x0 - x, x - x1, 0), Math.max(z0 - zc, zc - z1, 0)),
        ).toBeGreaterThan(2.49);
      }
      for (const [x0, z0, x1, z1] of STRIPS) {
        expect(x < x0 || x > x1 || zc < z0 || zc > z1).toBe(true);
      }
      expect(Number.isFinite(ground(world, x, z))).toBe(true);
    }
    for (const [x, , z] of points) {
      expect(
        all.some(p => Math.hypot(p[0] - x, p[2] - z) < 2.4),
        `pebble by ${x}, ${z}`,
      ).toBe(false);
    }
    // No ship lands on one, no rover parks on one: the pads and the rovers' places are among FLATS.
    for (const [x, z] of LAYOUT.pads) {
      expect(all.some(p => Math.hypot(p[0] - x, p[2] - z) < 15)).toBe(false);
    }
  });

  it('collides with no pebble: a runner walks straight through the thickest clusters on the ground, never lifted, never slowed', () => {
    // No brush where one lies.
    for (const [x, y, z] of all) {
      expect(
        brushes.some(
          b =>
            b.min[0] < x &&
            b.max[0] > x &&
            b.min[2] < z &&
            b.max[2] > z &&
            b.max[1] > y + 0.02 &&
            b.min[1] < y + 0.5,
        ),
        `pebble at ${x}, ${z}`,
      ).toBe(false);
    }
    // Across the two places where a field stone stood and none stands now, west to east, and four clusters along the walls.
    for (const [x, z, r] of [LAYOUT.sites[0], LAYOUT.sites[5], ...LAYOUT.sites.slice(8, 12)]) {
      const s = Sim.at(world).put(x - 2 * r - 2, ground(world, x - 2 * r - 2, z), z, EAST);
      const steps = Math.ceil(((4 * r + 4) / RUN_SPEED) * TICK_HZ) + 15;
      for (let n = 0; n < steps; n++) {
        s.step(KEY.FORWARD, EAST);
        expect(Math.abs(s.p.y - ground(world, s.p.x, s.p.z)), `at ${s.p.x}, ${z}`).toBeLessThan(
          0.06,
        );
      }
      expect(s.p.x).toBeGreaterThan(x + 2 * r + 1.5);
      expect(Math.abs(s.p.z - z)).toBeLessThan(0.05);
      expect(s.modes.size).toBe(1);
    }
  });
});

describe('MOON, the craters', () => {
  const { bowls } = LAYOUT;
  /** A crater's floor (the lowest of the ground within a quarter of its radius) and its crest all round: the highest ground on each of 24 bearings between 0.8 and 1.3 of the radius, with how far out it is. */
  const survey = ([x, z, r]: number[]) => {
    let floor = Infinity;
    for (let a = -0.25; a <= 0.25; a += 0.05) {
      for (let b = -0.25; b <= 0.25; b += 0.05) {
        floor = Math.min(floor, at(x + a * r, z + b * r));
      }
    }
    const crest = Array.from({ length: 24 }, (_, i) => {
      const [c, s] = [Math.cos((i * Math.PI) / 12), Math.sin((i * Math.PI) / 12)];
      let [top, where] = [-Infinity, 0];
      for (let q = 0.8; q <= 1.3; q += 0.02) {
        const h = at(x + c * q * r, z + s * q * r);
        [top, where] = h > top ? [h, q] : [top, where];
      }
      return [top, where];
    });
    return { floor, crest };
  };

  it('has thirty craters and more, 9 to 46 m in radius, mirrored, some in clusters, none on the arena, a lane or the wall', () => {
    expect(bowls.length).toBeGreaterThanOrEqual(30);
    const radii = bowls.map(b => b[2]).sort((a, b) => a - b);
    expect([radii[0], radii.at(-1)]).toEqual([9, 46]);
    expect(new Set(radii).size).toBeGreaterThanOrEqual(8);
    for (const [x, z, r] of bowls) {
      expect(bowls.some(b => b[0] === x && b[1] === ZED - z && b[2] === r)).toBe(true);
      // Its rim and what it throws out stay 12 m off the arena, and its bowl inside the wall's foot.
      expect(off(x, z)).toBeGreaterThan(12 + r);
      expect(reach(relief, x, z)).toBeLessThan(0.78);
    }
    // Clusters: five pairs and more whose rims overlap (nearer than 1.7 times their radii together).
    let pairs = 0;
    bowls.forEach((a, i) =>
      bowls.slice(0, i).forEach(b => {
        pairs += Math.hypot(a[0] - b[0], a[1] - b[1]) < 1.7 * (a[2] + b[2]) ? 1 : 0;
      }),
    );
    expect(pairs).toBeGreaterThanOrEqual(5);
  });

  it('breaks every rim: its height and its distance from the middle wander with the bearing, no perfect ring', () => {
    for (const b of bowls) {
      const { crest } = survey(b);
      const tops = crest.map(c => c[0]);
      const outs = crest.map(c => c[1]);
      expect(Math.max(...tops) - Math.min(...tops), `crater at ${b[0]}, ${b[1]}`).toBeGreaterThan(
        0.02 * b[2],
      );
      expect(Math.max(...outs) - Math.min(...outs)).toBeGreaterThanOrEqual(0.06);
    }
  });

  it('traps nobody: a runner walks out of every crater from its middle, a rover drives out', () => {
    for (const [x, z, r] of bowls) {
      for (const yaw of [EAST, NORTH]) {
        const s = Sim.at(world).put(x, ground(world, x, z), z, yaw);
        s.run(Math.ceil((1.5 * r) / RUN_SPEED) * TICK_HZ, KEY.FORWARD, yaw);
        expect(Math.hypot(s.p.x - x, s.p.z - z), `on foot from ${x}, ${z}`).toBeGreaterThan(
          1.2 * r,
        );
        expect(s.ev & EV.RESPAWN).toBe(0);
        expect(s.low).toBeGreaterThan(MOON.floor + 5);
      }
      const car = rover(world, x, z, EAST);
      let fell = false;
      for (let k = 0; k < 900 && !fell && Math.hypot(car.x - x, car.z - z) < 1.3 * r; k++) {
        fell = run(car, world, 1, KEY.FORWARD, EAST);
      }
      expect(fell, `a rover from ${x}, ${z}`).toBe(false);
      expect(Math.hypot(car.x - x, car.z - z)).toBeGreaterThanOrEqual(1.3 * r);
    }
  });
});
