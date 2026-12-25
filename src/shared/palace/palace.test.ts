// The Dictator's palace (palace/): every place a body is put stands over a floor with room, the
// brushes neither overlap nor leave a crack, each parkour line lands with the real physics, the
// great stair is walked up from the floor and solid under, and the throne is out of any reach. The boss mode plays it by default. PALACE passed explicitly.
import { describe, expect, it } from 'vitest';
import { LAIRS, BOSS_MAP } from '../boss/data';
import { DOUBLE_JUMP_SPEED, GRAB_MAX } from '../constants/movement';
import { GRAVITY, JUMP_SPEED } from '../constants/core';
import { cracks, overlaps, room as roomAt } from '../mapcheck/geometry';
import { ARENAS, MAPS, mapOf } from '../maps';
import { canStand, floorAt } from '../physics/collision';
import { Room } from '../room';
import { bodyTop, build } from '../world';
import { Sim, toward } from '../../../test/pilot';
import { fly } from '../../../test/routes';
import { join } from '../../../test/room';
import { Bot } from '../bot';
import type { Sight } from '../bot/types';
import { PLAYER_R } from '../constants/core';
import { KITS, ROLE } from '../kit';
import { move, spawn } from '../physics';
import { go, leap } from '../routes/legs';
import { FLAG } from '../types';
import type { FlagState, PlayerState } from '../types';
import { COVER, GALLERY, PALACE_KEY, PARAPET, SPOTS, STAIR, TOWER } from './data';
import type { Vec3 } from './data';
import { JUMPS } from './jumps';
import { PALACE } from './level';

const w = build(PALACE);

/** Whether a body stands at p: on a floor there, with room round it. */
const stands = ([x, y, z]: readonly number[]) =>
  floorAt(w, x, z, y + 0.5) === y && canStand({ x, y, z } as never, w);

describe('the palace: the map', () => {
  it('is an arena, out of the maps the menus and the rotation offer', () => {
    expect(ARENAS[PALACE_KEY]).toBe(PALACE);
    expect(Object.keys(MAPS)).not.toContain(PALACE_KEY);
    expect(mapOf(PALACE_KEY)).toBe(PALACE);
    expect(mapOf(PALACE_KEY, 'boss')).toBe(PALACE);
  });

  it('stands every spawn, rack and pick-up over a floor with room', () => {
    const points = [
      ...PALACE.teams.flatMap(t => [
        ...t.spawns,
        ...[t.rack, t.blade, t.rail, t.rifle, t.flak, t.rocket].filter(p => p !== undefined),
      ]),
      ...(PALACE.packs ?? []),
      ...(PALACE.ammo ?? []),
      ...(PALACE.vests ?? []),
      ...(PALACE.furies ?? []),
    ];
    for (const p of points) {
      expect(stands(p), `${p}`).toBe(true);
    }
  });

  it('has no brushes inside each other and no crack to be stuck in', () => {
    expect(overlaps(PALACE.brushes)).toEqual([]);
    expect(cracks(PALACE.brushes)).toEqual([]);
  });

  it('is mirrored east to west', () => {
    const key = (min: number[], max: number[]) => [...min, ...max].map(v => v.toFixed(3)).join();
    const all = new Set(PALACE.brushes.map(b => key(b.min, b.max)));
    const alone = PALACE.brushes.filter(
      ({ min: [x0, y0, z0], max: [x1, y1, z1] }) => !all.has(key([-x1, y0, z0], [-x0, y1, z1])),
    );
    expect(alone).toEqual([]);
  });

  it('flies every parkour line with the real physics', () => {
    const failed: string[] = [];
    for (const [k, { from, legs }] of JUMPS.entries()) {
      const sim = new Sim({ ...Sim.at(w).p }, w).put(...from);
      const l = legs[0];
      const to = l.k === 'leap' ? l.at : l.to;
      sim.p.yaw = toward(from[0], from[2], to[0], to[1]);
      const f = fly(sim, legs);
      if (!f.ok) {
        failed.push(`line ${k} from ${from}: ${JSON.stringify(f.failed)}`);
      }
    }
    expect(failed).toEqual([]);
  });
});

/** The gaps of the east gallery's parapet, [z0, z1], north to south, the walk's ends included. */
const gaps = (): [number, number][] => {
  const ends = [GALLERY.north, ...PARAPET.runs.flat(), GALLERY.south];
  return Array.from({ length: ends.length / 2 }, (_, k) => [ends[2 * k], ends[2 * k + 1]]);
};

/** A bot sent to a fixed point: the boss mode's goals put aside. */
class Sent extends Bot {
  public to: Vec3 = [0, 0, 0];

  protected goalOf(_s: Sight): Vec3 {
    return this.to;
  }
}

/** Ticks a bot of the class takes from `from` to within a metre of `to` on its floor, or -1 past 20 s. */
const reach = (role: number, from: Vec3, to: Vec3): number => {
  const kit = KITS[role];
  const home: FlagState = { state: FLAG.HOME, by: 0, x: 0, y: 0, z: 0, left: 0 };
  const me: PlayerState = { ...spawn(1, w, 0, 0), ammo: 10, mag: 5, blade: true };
  [me.x, me.y, me.z] = from;
  const bot = new Sent(1);
  bot.to = to;
  for (let k = 0; k < 20 * 60; k++) {
    if (Math.hypot(me.x - to[0], me.z - to[2]) < 1 && Math.abs(me.y - to[1]) < 0.3) {
      return k;
    }
    const s = { me: { id: 1, team: 0, state: me }, others: [], flags: [home, home], world: w, kit };
    move(me, { ...bot.think(s as never), seq: k & 0xffff }, w, 0, [], kit);
  }
  return -1;
};

// A ninja bot stood for good on the gallery at a parapet gap's edge, over its goal on the floor at
// the gallery's foot (the user, 2026-12-20: "corrige le ninja coincé"): it took itself there, 0.6 m
// off flat (bot/movement.ts pilot()).
describe("the palace: the galleries' parapet gaps", () => {
  it('leaves each gap a body and a metre wide', () => {
    for (const [z0, z1] of gaps()) {
      expect(z1 - z0, `${z0} to ${z1}`).toBeGreaterThanOrEqual(2 * PLAYER_R + 1);
    }
  });

  it('is pulled up through each gap by every class, east and west, with the real physics', () => {
    const failed: string[] = [];
    for (const role of [ROLE.MARINE, ROLE.NINJA, ROLE.HUNTER]) {
      for (const s of [1, -1]) {
        for (const [z0, z1] of gaps()) {
          const z = (z0 + z1) / 2;
          const sim = new Sim({ ...Sim.at(w).p }, w).put(s * (GALLERY.x - 0.9), 0, z);
          sim.kit = KITS[role];
          sim.p.yaw = toward(sim.p.x, z, s * GALLERY.x, z);
          const f = fly(sim, [
            leap([s * (GALLERY.x - 0.9), z], [s * (GALLERY.x + 0.75), z], GALLERY.top, {
              sprint: false,
            }),
          ]);
          if (!f.ok) {
            failed.push(`role ${role} at ${s * GALLERY.x}, ${z}: ${JSON.stringify(f.failed?.at)}`);
          }
        }
      }
    }
    expect(failed).toEqual([]);
  });

  it('takes a ninja bot up and down through each gap, and off its edge to a goal at its foot', () => {
    const failed: string[] = [];
    for (const s of [1, -1]) {
      for (const [z0, z1] of gaps()) {
        const z = (z0 + z1) / 2;
        const [floor, walk, foot]: Vec3[] = [
          [s * 16, 0, z],
          [s * 22, GALLERY.top, z],
          [s * (GALLERY.x - 0.6), 0, z],
        ];
        for (const [a, b] of [
          [floor, walk],
          [walk, floor],
          [walk, foot],
        ]) {
          if (reach(ROLE.NINJA, a, b) < 0) {
            failed.push(`${a} to ${b}`);
          }
        }
      }
    }
    expect(failed).toEqual([]);
  });
});

describe("the palace: the Dictator's places", () => {
  it('stands him over a floor with room in each phase', () => {
    const lair = LAIRS[PALACE_KEY];
    for (const seat of [lair.throne, lair.arena]) {
      expect(stands(seat), `${seat}`).toBe(true);
    }
    expect(roomAt(PALACE.brushes, SPOTS.arena)).toBeGreaterThan(5);
  });

  it('puts the throne out of reach: no floor near the tower within a jump, a double jump and a hand', () => {
    const reach =
      JUMP_SPEED ** 2 / (2 * GRAVITY) + DOUBLE_JUMP_SPEED ** 2 / (2 * GRAVITY) + GRAB_MAX;
    const tops = PALACE.brushes
      .filter(b => b.max[1] < TOWER.top && !b.sheer)
      // Within 8 m of the tower's foot: a leap carries no farther.
      .filter(
        b =>
          b.min[2] <= STAIR.back + 8 && b.max[0] >= -TOWER.half - 8 && b.min[0] <= TOWER.half + 8,
      )
      .map(bodyTop);
    expect(Math.max(...tops) + reach).toBeLessThan(TOWER.top);
  });

  // The user, 2026-12-25: his energy balls are dodged round the arena's middle, no bunker.
  it('leaves the floor round him clear of low cover, 11 m out, and all the way to the stair', () => {
    const [x, , z] = SPOTS.arena;
    for (const [x0, x1, z0, z1] of [...COVER.middle, ...COVER.east]) {
      const [dx, dz] = [Math.max(x0 - x, x - x1, 0), Math.max(z0 - z, z - z1, 0)];
      expect(Math.hypot(dx, dz)).toBeGreaterThan(11);
      expect(x0 > 9 || z0 > z).toBe(true);
    }
  });
});

describe('the palace: the great stair', () => {
  it('is walked up from the floor to the landing by every class, with no jump', () => {
    for (const role of [ROLE.MARINE, ROLE.NINJA, ROLE.HUNTER]) {
      for (const x of [-5, 0, 5]) {
        const sim = new Sim({ ...Sim.at(w).p }, w).put(x, 0, STAIR.front + 3);
        sim.kit = KITS[role];
        sim.p.yaw = 0;
        expect(fly(sim, [go(x, STAIR.back + 1, STAIR.top)]).ok, `role ${role} at ${x}`).toBe(true);
      }
    }
  });

  it('is solid: no floor under its landing or its steps', () => {
    for (const [x, z] of [
      [0, -28],
      [7, -28],
      [-7, -25],
      [0, -24],
    ]) {
      expect(stands([x, 0, z])).toBe(false);
    }
  });
});

describe('the palace: the boss mode', () => {
  it('is the map a boss room plays unless its rules name another', () => {
    expect(BOSS_MAP).toBe(PALACE_KEY);
    const room = new Room({ mode: 'boss' });
    expect(room.mapName).toBe(PALACE_KEY);
    expect(room.world.def).toBe(PALACE);
  });

  it("seats him on his throne and sends the first wave from the guards' corners", () => {
    const room = new Room({ mode: 'boss', bots: 4 });
    join(room, 'h');
    for (let i = 0; i < 120; i++) {
      room.tick();
    }
    const throne = room.ctf.boss!;
    const boss = room.players().find(p => p.info.id === throne.boss)!;
    expect([boss.state.x, boss.state.y, boss.state.z]).toEqual(SPOTS.throne);
    expect(throne.guards.length).toBeGreaterThan(0);
  });
});
