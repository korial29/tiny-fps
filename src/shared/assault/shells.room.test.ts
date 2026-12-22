// Shell fire on the landing's beach (issue #964, assault/shells.ts, room/shells.ts): drawn from the
// match's seed, in the band and clear of the groundings and the spawns, announced SHELL_WARN before
// the hit, its damage falling off with the distance on both teams, its throw, and the fire over once
// a bunker falls. The arena with the landing's places (test/assault.ts), and the real map's band.
import { describe, expect, it } from 'vitest';
import { PLAYER_R, TICK_HZ } from '../constants/core';
import { ARMOR_MAX, HP_MAX } from '../constants/health';
import { BEACHHEAD as LANDFALL } from '../beachhead/level';
import { Room } from '../room';
import type { Player } from '../room/shared';
import { MODE } from '../types';
import { build } from '../world';
import type { Brush } from '../world';
import { BEACHHEAD, LANDING } from '../../../test/assault';
import { join } from '../../../test/room';
import { RUN_TICKS } from '.';
import { ROUND, SHELL_CLEAR, SHELL_COVER, SHELL_GAP, SHELL_HP } from './data';
import type { Assault } from './match';
import { WARN_TICKS, coverBoxes, drawShell, keepOut, offCover, shellHp } from './shells';
import type { Shell } from './shells';

const room = (seed?: number) => {
  const r = new Room(
    { mode: 'assault', bots: 0, ...(seed === undefined ? {} : { seed }) },
    BEACHHEAD,
  );
  const red = r['peers'].get(join(r, 'red'))! as Player;
  const blue = r['peers'].get(join(r, 'blue'))! as Player;
  r.tick();
  return { r, red, blue, a: r.ctf.assault! };
};

/** Every shell that hits in the first `n` ticks of the round, as drawn. */
const fired = (r: Room, a: Assault, n: number): Shell[] => {
  const out: Shell[] = [];
  for (let k = 0; k < n; k++) {
    const s = a.shell;
    r.tick();
    if (s && a.shell !== s && a.t >= s.hit) {
      out.push(s);
    }
  }
  return out;
};

/** Ticks until the next shell is announced on the wire, and that shell. */
const announced = (r: Room, a: Assault): Shell => {
  while (!a.wire().shell) {
    r.tick();
  }
  return a.wire().shell!;
};

/** Puts `p` still, `d` metres east of the spot of `s`, on its ground, with full health and armour. */
const near = (p: Player, s: Shell, d: number) =>
  Object.assign(p.state, {
    x: s.x + d,
    y: s.y,
    z: s.z,
    vx: 0,
    vy: 0,
    vz: 0,
    hp: HP_MAX,
    armor: ARMOR_MAX,
    mode: MODE.GROUND,
  });

/** Ticks to the hit of `s`, keeping `ps` where they stand until then. */
const toHit = (r: Room, a: Assault, s: Shell, ps: [Player, number][]) => {
  while (a.t < s.hit - 1) {
    r.tick();
    ps.forEach(([p, d]) => near(p, s, d));
  }
  r.tick();
};

describe('the landing: shell fire', () => {
  it('draws the same shells from the same seed, others from another', () => {
    const [one, two, other] = [room(7), room(7), room(8)];
    const shells = [one, two, other].map(({ r, a }) => fired(r, a, 30 * TICK_HZ));
    expect(shells[0].length).toBeGreaterThanOrEqual(7);
    expect(shells[1]).toEqual(shells[0]);
    expect(shells[2]).not.toEqual(shells[0]);
  });

  it('fires one every 3 to 4 s, in the band, clear of every grounding and spawn', () => {
    const { r, a } = room(3);
    const shells = fired(r, a, 60 * TICK_HZ);
    const [x0, z0, x1, z1] = LANDING.shells;
    const keep = keepOut(
      LANDING,
      r.world.def.teams.flatMap(t => t.spawns),
    );
    shells.forEach((s, k) => {
      const gap = s.hit - (k ? shells[k - 1].hit : 0);
      expect(gap).toBeGreaterThanOrEqual(SHELL_GAP[0] * TICK_HZ);
      expect(gap).toBeLessThanOrEqual(SHELL_GAP[1] * TICK_HZ);
      expect(s.x).toBeGreaterThanOrEqual(x0);
      expect(s.x).toBeLessThanOrEqual(x1);
      expect(s.z).toBeGreaterThanOrEqual(z0);
      expect(s.z).toBeLessThanOrEqual(z1);
      keep.forEach(([x, z]) =>
        expect(Math.hypot(s.x - x, s.z - z)).toBeGreaterThanOrEqual(SHELL_CLEAR),
      );
    });
  });

  it("keeps the real map's shells on its beach, off its groundings, spawns and covers", () => {
    const world = build(LANDFALL);
    const def = LANDFALL.assault!;
    const keep = keepOut(
      def,
      LANDFALL.teams.flatMap(t => t.spawns),
    );
    const [x0, z0, x1, z1] = def.shells;
    const cover = coverBoxes(world, def);
    // Barriers, wedges, rocks, the seawall: every brush a crouched runner hides behind.
    expect(cover.length).toBeGreaterThan(100);
    expect(coverBoxes(world, def)).toBe(cover);
    let spots = 0;
    for (let seed = 0; seed < 100; seed++) {
      for (let k = 0; k < 100; k++) {
        const s = drawShell(def, keep, cover, seed, 1, 1, k, 0);
        if (!s.spot) {
          continue;
        }
        spots++;
        expect(s.x >= x0 && s.x <= x1 && s.z >= z0 && s.z <= z1).toBe(true);
        expect(
          Math.min(...keep.map(([x, z]) => Math.hypot(s.x - x, s.z - z))),
        ).toBeGreaterThanOrEqual(SHELL_CLEAR);
        expect(Math.min(...cover.map(c => offCover(c, s.x, s.z)))).toBeGreaterThanOrEqual(
          SHELL_COVER,
        );
      }
    }
    // Under 1 % of the shells skipped.
    expect(spots).toBeGreaterThan(9_900);
  });

  it('keeps off the hollows of the ground too (AssaultDef.hollows)', () => {
    const hollows = [
      [0, 0, 3],
      [-20, 30, 2],
    ] as const;
    const near = (def: typeof LANDING) =>
      Array.from({ length: 2000 }, (_, k) => drawShell(def, [], [], 1, 0, 1, k, 0)).filter(s =>
        hollows.some(([x, z, r]) => Math.hypot(s.x - x, s.z - z) < r + SHELL_COVER),
      ).length;
    expect(near(LANDING)).toBeGreaterThan(20);
    expect(near({ ...LANDING, hollows })).toBe(0);
  });

  it('leaves a runner tight against his cover, with no armour, on his feet', () => {
    expect(shellHp(SHELL_COVER - PLAYER_R)).toBeLessThan(HP_MAX);
  });

  it('takes for a cover what stands on the ground and rises, not the ground, a slab or a roof', () => {
    const box = (x: number, y0: number, y1: number): Brush => ({
      min: [x, y0, 0],
      max: [x + 1, y1, 1],
      top: 1,
      side: 1,
    });
    const def = {
      ...BEACHHEAD,
      brushes: [
        { min: [-90, 0, -90], max: [90, 1, 90], top: 1, side: 1 } as Brush,
        box(0, 1, 2),
        box(10, 1, 1.3),
        box(20, 4, 5),
        box(43, 1, 2),
        box(60, 1, 2),
      ],
    };
    expect(coverBoxes(build(def), LANDING)).toEqual([
      [0, 0, 1, 1],
      [43, 0, 44, 1],
    ]);
  });

  it('announces each shell WARN_TICKS (1.5 s) before its hit, not sooner', () => {
    const { r, a } = room(5);
    const s = announced(r, a);
    expect(WARN_TICKS).toBe(1.5 * TICK_HZ);
    expect(a.t).toBe(s.hit - WARN_TICKS);
    while (a.t < s.hit - 1) {
      r.tick();
      expect(a.wire().shell).toEqual(s);
    }
    r.tick();
    // Hit: the next one is drawn, and not on the wire yet.
    expect(a.shell).not.toEqual(s);
    expect(a.wire().shell).toBeUndefined();
  });

  it('takes 12 within 2 m, falling in a line to nothing at 6 m', () => {
    expect([0, 1, 2, 3, 4, 5, 5.5, 6, 9].map(shellHp)).toEqual([12, 12, 12, 9, 6, 3, 2, 0, 0]);
    expect(SHELL_HP).toBeGreaterThan(HP_MAX + ARMOR_MAX);
  });

  it('downs a body through full armour within 2 m and hurts both teams by the distance', () => {
    const { r, a, red, blue } = room(11);
    while (a.t <= RUN_TICKS) {
      r.tick();
    }
    const s = announced(r, a);
    toHit(r, a, s, [
      [red, 1.5],
      [blue, -4],
    ]);
    expect(red.state.down).toBeGreaterThan(0);
    // 6 at 4 m: the armour's 3, then 3 of his 8.
    expect(blue.state.down).toBe(0);
    expect([blue.state.armor, blue.state.hp]).toEqual([0, HP_MAX - 3]);
  });

  it('throws who stays up away from the burst and up, and leaves who stands past 6 m', () => {
    const { r, a, red, blue } = room(11);
    while (a.t <= RUN_TICKS) {
      r.tick();
    }
    const s = announced(r, a);
    toHit(r, a, s, [
      [red, 5],
      [blue, -7],
    ]);
    expect(red.state.down).toBe(0);
    expect(red.state.hp).toBe(HP_MAX);
    expect(red.state.armor).toBe(ARMOR_MAX - shellHp(5));
    expect(red.state.vx).toBeGreaterThan(0);
    expect(red.state.vy).toBeGreaterThan(0);
    expect([blue.state.hp, blue.state.armor, blue.state.vx]).toEqual([HP_MAX, ARMOR_MAX, 0]);
  });

  it('stops for the round when the first bunker falls, and starts again the next round', () => {
    const { r, a } = room(2);
    fired(r, a, 10 * TICK_HZ);
    a.fallen[0] = true;
    const left = a.shell && a.t >= a.shell.hit - WARN_TICKS ? 1 : 0;
    expect(fired(r, a, 20 * TICK_HZ)).toHaveLength(left);
    expect(a.shell).toBeUndefined();
    expect(a.wire().shell).toBeUndefined();
    // The round's end clears the fall: the next round is shelled again.
    a.t = ROUND * TICK_HZ - 1;
    r.tick();
    expect(a.round).toBe(2);
    expect(fired(r, a, 10 * TICK_HZ).length).toBeGreaterThanOrEqual(2);
  });
});
