import { describe, expect, it } from 'vitest';
import * as lines from '../../test/lines';
import { problems, takes } from '../../test/pickups';
import { EAST, NORTH, SOUTH, Sim } from '../../test/pilot';
import { FLAK_MAX } from './flak/constants';
import { PLAYER_R, RUN_SPEED } from './constants/core';
import { RACK_R } from './constants/guns';
import { ROOFTOPS } from './map';
import { spawn } from './physics';
import { EV, KEY, MODE } from './types';
import type { PlayerState } from './types';
import { touches } from './ctf';
import { world } from '../../test/map';

const { teams } = ROOFTOPS;

describe('ROOFTOPS, racks and packs', () => {
  it('stands each rack and pack on a top clear of brushes, off the flag bases', () => {
    expect(problems(ROOFTOPS)).toEqual([]);
  });

  it('has a rack on each spawn roof and a few health packs on the roofs between', () => {
    expect(teams.map(t => t.rack)).toEqual([
      [11, 10, 69],
      [17, 12.4, -1.2],
    ]);
    expect(ROOFTOPS.packs).toHaveLength(3);
    expect(ROOFTOPS.ammo).toHaveLength(3);
    expect(ROOFTOPS.cells).toHaveLength(3);
  });

  it('has a katana rack 2.5 m from each gun rack, on its roof, outside its circle and the spawns’', () => {
    expect(teams.map(t => t.blade)).toEqual([
      [13.5, 10, 69],
      [14.5, 12.4, -1.2],
    ]);
    for (const { rack, blade, spawns } of teams) {
      expect(Math.hypot(blade![0] - rack![0], blade![2] - rack![2])).toBeCloseTo(2.5, 6);
      expect(blade![1]).toBe(rack![1]);
      for (const [x, y, z] of spawns) {
        expect(y === blade![1] && Math.hypot(x - blade![0], z - blade![2]) < RACK_R).toBe(false);
      }
    }
  });

  it('has a flak rack 2.5 m further along the row of racks, clear of the spawns, where a marine stands and takes it', () => {
    expect(teams.map(t => t.flak)).toEqual([
      [21, 10, 69],
      [7, 12.4, -1.2],
    ]);
    for (const { rifle, flak, spawns } of teams) {
      expect(Math.hypot(flak![0] - rifle![0], flak![2] - rifle![2])).toBeCloseTo(2.5, 6);
      for (const [x, y, z] of spawns) {
        expect(y === flak![1] && Math.hypot(x - flak![0], z - flak![2]) < RACK_R).toBe(false);
      }
      expect(takes(ROOFTOPS, flak!)).toBe(FLAK_MAX);
    }
  });
});

describe('ROOFTOPS, the lines the course is laid out for', () => {
  /** A sim of the course, the player at (x, y, z) facing yaw. */
  const at = (x: number, y: number, z: number, yaw = NORTH) =>
    new Sim(spawn(0, world, 0), world).put(x, y, z, yaw);
  /** Standing on a roof: its height, and the box it is over. */
  const onRoof = (p: PlayerState, y: number, [x0, z0, x1, z1]: number[]) =>
    p.ground && p.y === Math.fround(y) && p.x > x0 && p.x < x1 && p.z > z0 && p.z < z1;
  const [A, B, C, E, F, G] = [
    [4, 57.7, 24, 76],
    [4, 36, 24, 53.5],
    [4, 20, 24, 36],
    [27, 20, 47, 50],
    [4, -5, 24, 7],
    [27, 60, 47, 76],
  ];

  it('crosses the 4.2 m gap from the start roof to the next with a run and a jump', () => {
    const s = Sim.at(world, 2);
    expect(onRoof(s.p, 10, A)).toBe(true);
    lines.gapAB(s);
    expect(onRoof(s.p, 10, B)).toBe(true);
  });

  it('does not cross it by walking off the edge: the hands have nothing to catch, it falls', () => {
    const s = Sim.at(world, 2);
    s.goTo(16, 57.5);
    // Straight on into the gap: it falls away from both roofs, never up onto the far one.
    const fell = s.until(p => p.y < -10, KEY.FORWARD, NORTH, 400);
    expect(fell).toBeGreaterThan(0);
    expect(s.ev & EV.GRAB).toBe(0);
    expect(s.p.z).toBeGreaterThan(53.5);
  });

  it('climbs from the low roof to the high one by the 2.4 m ledge: a jump, a catch, a climb', () => {
    const s = at(22, 10, 45);
    lines.ledgeBC(s);
    expect(onRoof(s.p, 12.4, C)).toBe(true);
    expect(s.ev & (EV.GRAB | EV.CLIMB)).toBe(EV.GRAB | EV.CLIMB);
  });

  it('crosses the 13 m chasm to the far roof only by sprint, jump and dash, or by a double jump', () => {
    const tries = (to: 'F' | 'C', how: Parameters<typeof lines.chasm>[2]) => {
      const s = to === 'F' ? at(22, 12.4, 35) : at(22, 12.4, -3, SOUTH);
      lines.chasm(s, to, how);
      return { ok: onRoof(s.p, 12.4, to === 'F' ? F : C), fell: s.low < ROOFTOPS.floor + 1 };
    };
    for (const to of ['F', 'C'] as const) {
      // The moves: a sprint, a jump, and a dash or a double jump partway.
      expect(tries(to, { sprint: true, dash: 40 }).ok, `${to}, sprint and dash`).toBe(true);
      expect(tries(to, { sprint: true, double: 40 }).ok, `${to}, sprint and double jump`).toBe(
        true,
      );
      // Each alone, or without the sprint, is short of it: a fall to the kill floor.
      const short = [
        tries(to, { sprint: true }),
        tries(to, { sprint: false }),
        ...[30, 40, 50].map(d => tries(to, { sprint: false, dash: d })),
        ...[30, 40, 50].map(d => tries(to, { sprint: false, double: d })),
      ];
      expect(short.map(r => [r.ok, r.fell])).toEqual(short.map(() => [false, true]));
    }
  });

  it('drops from the high roof to the east one by a jump across the 3 m alley', () => {
    const s = at(16, 12.4, 24.5, EAST);
    lines.alleyCE(s);
    expect(onRoof(s.p, 8, E)).toBe(true);
  });

  it('climbs the 2.0 m ledge on the east roof', () => {
    const s = at(30, 8, 24.5, SOUTH);
    lines.ledgeE(s);
    expect(s.p.y).toBe(10);
    expect(s.p.z).toBeGreaterThan(28);
    expect(s.ev & EV.CLIMB).toBe(EV.CLIMB);
  });

  it('runs along the long wall and kicks off it back to the roof', () => {
    const s = at(35.55, 8, 40);
    lines.wallrunE(s);
    expect(s.ev & (EV.WALLRUN_START | EV.WALLRUN_END)).toBe(EV.WALLRUN_START | EV.WALLRUN_END);
    expect(s.modes.has(MODE.WALLRUN)).toBe(true);
    // Eight metres or so along the wall, then off it, west.
    expect(s.p.z).toBeLessThan(36);
    expect(s.p.x).toBeLessThan(36 - PLAYER_R);
    expect(s.low).toBeGreaterThan(7.9);
  });

  it('runs along the long wall from a jump at a normal run, 0.3 m from it, with no sprint', () => {
    // The lane west of the wall (its face is at x = 36), a run to RUN_SPEED, then a jump.
    const s = at(35.3, 8, 46);
    s.until(p => -p.vz >= RUN_SPEED - 0.01, KEY.FORWARD, NORTH, 60);
    expect(s.p.mode).toBe(MODE.GROUND);
    s.step(KEY.FORWARD | KEY.JUMP, NORTH);
    s.until(p => p.mode === MODE.WALLRUN, KEY.FORWARD, NORTH, 20);
    expect(s.p.mode).toBe(MODE.WALLRUN);
    const z0 = s.p.z;
    s.until(p => p.mode !== MODE.WALLRUN, KEY.FORWARD, NORTH, 100);
    // Most of a second along the wall, 4 m or more, against it.
    expect(z0 - s.p.z).toBeGreaterThan(4);
    expect(s.p.x).toBeCloseTo(36 - PLAYER_R, 1);
    expect(s.ev & EV.WALLRUN_START).toBe(EV.WALLRUN_START);
  });

  it('slides under the lintel on a sprint, and stands again beyond it', () => {
    const s = at(28.8, 8, 25, SOUTH);
    lines.slideE(s);
    expect(s.modes.has(MODE.SLIDE)).toBe(true);
    expect(s.p.z).toBeGreaterThan(46.4);
    expect(onRoof(s.p, 8, E)).toBe(true);
    expect(s.p.mode).toBe(MODE.GROUND);
  });

  it('crosses the beam to the far roof', () => {
    const s = at(41.75, 8, 49);
    lines.beamEG(s);
    expect(onRoof(s.p, 8, G)).toBe(true);
    expect(s.low).toBeGreaterThan(7.9);
  });

  it('flies the whole course from the start: every move, every mode, and ends on the far roof', () => {
    const s = Sim.at(world, 0);
    lines.gapAB(s);
    lines.ledgeBC(s);
    lines.chasm(s, 'F');
    lines.chasm(s, 'C', { sprint: true, double: 40 });
    lines.alleyCE(s);
    lines.ledgeE(s);
    lines.wallrunE(s);
    lines.slideE(s);
    lines.beamEG(s);
    expect(onRoof(s.p, 8, G)).toBe(true);
    // Never fell to the kill floor: every line was made, not rescued.
    expect(s.low).toBeGreaterThan(7.9);
    // Every mode a runner gets into on foot: RIDE is a rover's seat, CLING the xenomorph's, SWIM
    // Landfall's sea, TOW and DANGLE the ninja's chain; the lines press no crouch before the big
    // drop off the beam, which they take on the feet (HARD), so none rolls; ROOFTOPS has no low
    // obstacle to vault (physics/vault.test.ts has its own).
    const off: number[] = [
      MODE.RIDE,
      MODE.CLING,
      MODE.SWIM,
      MODE.TOW,
      MODE.DANGLE,
      MODE.ROLL,
      MODE.VAULT,
    ];
    expect([...s.modes].sort()).toEqual(
      Object.values(MODE)
        .filter(m => !off.includes(m))
        .sort(),
    );
    // Every event but the respawn (nothing was rescued), the roll (no crouch before the drop) and the vault.
    expect(s.ev).toBe(
      Object.values(EV).reduce((a, b) => a | b, 0) & ~(EV.RESPAWN | EV.ROLL | EV.VAULT),
    );
  });
});

describe('ROOFTOPS, the flags', () => {
  const [red, blue] = teams.map(t => t.base);
  const there = (s: Sim, base: number[]) => touches(s.p, base as [number, number, number]);

  it('can be reached from the other base, and carried back to it, with the moves alone', () => {
    // Red runs the course out to blue's flag; the same player then carries it home the other way.
    const s = Sim.at(world, 0);
    lines.gapAB(s);
    lines.ledgeBC(s);
    lines.chasm(s, 'F');
    s.goTo(blue[0], blue[2]);
    expect(there(s, blue)).toBe(true);
    lines.chasm(s, 'C', { sprint: true, double: 40 });
    lines.dropCB(s);
    lines.gapBA(s);
    s.goTo(red[0], red[2]);
    expect(there(s, red)).toBe(true);
    // Never fell: the way back is made with the moves too, not rescued by a respawn.
    expect(s.low).toBeGreaterThan(9.9);
    expect(s.ev & EV.RESPAWN).toBe(0);
  });
});
