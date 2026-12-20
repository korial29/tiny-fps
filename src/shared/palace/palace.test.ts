// The Dictator's palace (palace/): every place a body is put stands over a floor with room, the
// brushes neither overlap nor leave a crack, each parkour line lands with the real physics, the
// bunker is open to the floor (its roof, its hatch, its doors, its slit) and the throne is out of
// any reach. The boss mode plays it by default. PALACE passed explicitly.
import { describe, expect, it } from 'vitest';
import { LAIRS, BOSS_MAP } from '../boss/data';
import { DOUBLE_JUMP_SPEED, GRAB_MAX } from '../constants/movement';
import { GRAVITY, JUMP_SPEED } from '../constants/core';
import { cracks, overlaps, room as roomAt } from '../mapcheck/geometry';
import { ARENAS, MAPS, mapOf } from '../maps';
import { canStand, floorAt } from '../physics/collision';
import { Room } from '../room';
import { bodyTop, build, ray } from '../world';
import { Sim, toward } from '../../../test/pilot';
import { fly } from '../../../test/routes';
import { join } from '../../../test/room';
import { BUNKER, PALACE_KEY, SPOTS, TOWER } from './data';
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

describe("the palace: the Dictator's places", () => {
  it('stands him over a floor with room in each phase', () => {
    const lair = LAIRS[PALACE_KEY];
    for (const seat of [lair.throne, lair.arena, lair.bunker]) {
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
          b.min[2] <= BUNKER.back + 8 && b.max[0] >= -TOWER.half - 8 && b.min[0] <= TOWER.half + 8,
      )
      .map(bodyTop);
    expect(Math.max(...tops) + reach).toBeLessThan(TOWER.top);
  });

  it('leaves him open in his bunker: through the slit from the floor, the doors and the hatch', () => {
    const [x, , z] = SPOTS.bunker;
    const chest = 1.3;
    const seen = (from: [number, number, number]) => {
      const d = [x - from[0], chest - from[1], z - from[2]];
      const len = Math.hypot(...d);
      return ray(w, from as never, d.map(v => v / len) as never, len) >= len - 0.01;
    };
    // From the floor before the slit, from either door, from the roof by the hatch.
    expect(seen([0, 1.6, -12])).toBe(true);
    expect(seen([-8, 1.6, 4])).toBe(true);
    expect(seen([10, 1.6, (BUNKER.door[0] + BUNKER.door[1]) / 2])).toBe(true);
    expect(seen([-10, 1.6, (BUNKER.door[0] + BUNKER.door[1]) / 2])).toBe(true);
    expect(seen([2.2, BUNKER.roof + 1.6, z])).toBe(true);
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
